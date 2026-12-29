# GET /api/voice?text=...: reads a short text aloud with "Cori", a free open voice (Piper, made from public domain
# recordings), and sends back an MP3.
#
# It runs inside Vercel's free plan. Going over that plan's processor time would stop our other functions for up to 30 days,
# so every reading first asks the database for room (migration 014). When there is none, or the database does not answer,
# this says 503 and the app reads with the device's own voice. It keeps no text and learns nothing about the child.
import json, os, re, threading, time, unicodedata, urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

# Public values, the same as in config.js. tests/voice.js checks that they match.
SUPABASE_URL = 'https://tyiugvpbfswcweojxqhj.supabase.co'
SUPABASE_KEY = 'sb_publishable_S4NgAVhSvWESVtPavXd2ig_tAcHTHhA'

# The website itself, and the iPhone and Android apps, which load their pages from the device.
ORIGINS = {'https://mathsride.com', 'https://www.mathsride.com', 'capacitor://localhost', 'https://localhost'}
MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_voice')
# Vercel stops us after 30 seconds, so a longer text could never be finished. The device reads it instead.
MOST, TEXT = 150, re.compile(r"[\w\s.,;:?!%£€'’‘“”\"()\[\]&*=+/<>-]+")
# Processor time in thousandths of a second: for each reading, for each letter in it, and for starting up.
# From the live website's log ("read N letters in X ms"), plus a third, because the servers in Mumbai are slower than those in Washington.
PER_READING, PER_LETTER, START = 200, 16, 5000

lock, engine = threading.Lock(), None


def load():
    global engine
    if engine is None:
        import espeakng_loader
        import onnxruntime
        from phonemizer.backend import EspeakBackend
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        # Its maker's usage reports stay off.
        onnxruntime.disable_telemetry_events()
        EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        EspeakWrapper.set_library(espeakng_loader.get_library_path())
        options = onnxruntime.SessionOptions()
        # Vercel gives us one processor. More threads would only wait for each other, and that waiting used a third of the time.
        options.intra_op_num_threads = 1
        options.add_session_config_entry('session.intra_op.allow_spinning', '0')
        session = onnxruntime.InferenceSession(os.path.join(MODEL, 'model.onnx'), options, providers=['CPUExecutionProvider'])
        with open(os.path.join(MODEL, 'model.json'), encoding='utf-8') as file:
            settings = json.load(file)
        engine = session, EspeakBackend('en-gb', preserve_punctuation=True, with_stress=True), settings['phoneme_id_map'], settings['audio']['sample_rate']
    return engine


def has_room(cost):
    # Previews are behind a sign-in, and are how a new version is tried before its migration is live.
    if os.environ.get('VERCEL_ENV') == 'preview':
        return True
    body = json.dumps({'p_cost': cost}).encode()
    ask = urllib.request.Request(f'{SUPABASE_URL}/rest/v1/rpc/take_voice_time', body, {'apikey': SUPABASE_KEY, 'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(ask, timeout=3) as answer:
            return json.load(answer) is True
    except Exception as problem:
        print('take_voice_time failed', type(problem).__name__)
        return False


# The letter A in algebra, which the voice would otherwise read as the "a" in "a cat".
LETTER_A = re.compile(r'\bA\b(?= ?(?:$|[.,?!:)(]|(?:add|minus|times|equals|squared|cubed|to the power|divided|over|is|the subject|[b-z])\b))')


SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()


def in_words(n):
    if n < 20:
        return SMALL[n]
    if n < 100:
        return TENS[n // 10 - 2] + (' ' + SMALL[n % 10] if n % 10 else '')
    size, name = (100, 'hundred') if n < 1000 else (1000, 'thousand') if n < 10 ** 6 else (10 ** 6, 'million')
    rest = n % size
    return in_words(n // size) + ' ' + name + (' and ' if 0 < rest < 100 else ' ' if rest else '') + (in_words(rest) if rest else '')


# Whole numbers from 100 up, also "12,500". From digits, the sounds of "hundred and" come out joined to the next word, and she swallows them.
LONG = re.compile(r'(?<![\d.,])(?:[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{2,8})(?!\d|[.,]\d)')
# A short pause before these, in the sounds of the sentence, also keeps long numbers clear.
PAUSE = re.compile(r'(?<![,.]) (?=(?:ɪz|ˈad|ˈiːkwəlz|tə|tˈeɪk|mˈaɪnəs)\b)')


def worded(text):
    return LONG.sub(lambda number: in_words(int(number[0].replace(',', ''))), text)


def speak(text, bits=48):
    import lameenc
    import numpy
    session, sounds, numbers, rate = load()
    parts = []
    # One sentence at a time, with a short rest after each. "3.5" stays whole.
    for sentence in re.split(r'(?<=[.?!])\s+', LETTER_A.sub('eh', text)):
        words = worded(sentence)
        # Without a full stop at the end, a short sentence drags.
        said = sounds.phonemize([words if words[-1:] in ('.', '?', '!') else words + '.'], strip=True)[0]
        if words != sentence:
            said = PAUSE.sub(', ', said)
        said = unicodedata.normalize('NFD', said)
        ids = numbers['^'] + numbers['_']
        for sound in said:
            if sound in numbers:
                ids = ids + numbers[sound] + numbers['_']
        ids = numpy.array([ids + numbers['$']], numpy.int64)

        def wave_at(slow):
            # How much the voice varies, how slowly it speaks, and how much the length of its sounds varies. Any variation in length makes a short "Add 5." drag on for up to 6 seconds.
            return session.run(None, {'input': ids, 'input_lengths': numpy.array([ids.shape[1]], numpy.int64), 'scales': numpy.array([0.5, slow, 0], numpy.float32)})[0].squeeze()

        wave = wave_at(1.08)
        # She rushes through long numbers, at up to twice her usual speed. Then she says the sentence again, more slowly.
        pace = len(wave) / rate / max(1, sum(sound.isalpha() and sound not in 'ˈˌː' for sound in said))
        if pace < 0.08:
            wave = wave_at(1.08 * 0.085 / pace)
        parts += [wave / max(0.01, numpy.abs(wave).max()) * 0.8, numpy.zeros(rate // 4, numpy.float32)]
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(bits), encoder.set_in_sample_rate(rate), encoder.set_channels(1), encoder.set_quality(5), encoder.silence()
    return bytes(encoder.encode((numpy.concatenate(parts) * 32767).astype('<i2').tobytes()) + encoder.flush())


class handler(BaseHTTPRequestHandler):
    def reply(self, status, body=b'', kind='text/plain', keep='no-store'):
        origin = self.headers.get('origin', '')
        self.send_response(status)
        self.send_header('content-type', kind)
        self.send_header('content-length', str(len(body)))
        self.send_header('cache-control', keep)
        self.send_header('vary', 'Origin')
        if origin in ORIGINS:
            self.send_header('access-control-allow-origin', origin)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        text = ' '.join(parse_qs(urlsplit(self.path).query).get('text', [''])[0].split())
        if not text or len(text) > MOST or not TEXT.fullmatch(text):
            return self.reply(400)
        with lock:
            first = engine is None
            if not has_room(PER_READING + len(worded(text)) * PER_LETTER + (START if first else 0)):
                return self.reply(503)
            began = 0 if first else time.process_time()
            try:
                sound = speak(text)
                # Real processor time, to check the three numbers above against. A first reading includes the starting up.
                print(f'read {len(text)} letters in {round((time.process_time() - began) * 1000)} ms' + (', starting up' if first else ''))
            except Exception as problem:
                print('the voice failed', repr(problem))
                return self.reply(500)
        self.reply(200, sound, 'audio/mpeg', 'public, max-age=2592000, s-maxage=31536000, immutable')

    # The words are not written to the log.
    def log_message(self, *args):
        pass
