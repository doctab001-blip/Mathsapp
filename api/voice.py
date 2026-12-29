# GET /api/voice?text=...: reads a short text aloud with "Emma", a free open voice (Kokoro, Apache 2.0), and sends back an MP3.
#
# It runs inside Vercel's free plan. Going over that plan's processor time would stop our other functions for up to 30 days,
# so every reading first asks the database for room (migration 014). When there is none, or the database does not answer,
# this says 503 and the app reads with the device's own voice. It keeps no text and learns nothing about the child.
import json, os, re, threading, time, urllib.request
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
# Measured on the live website on 28 December 2026, on the slower of the two places it ran, Mumbai (6 letters took 1832, 19 took 3265, 22 took 3710,
# 54 took 8704, and 77 with starting up 17517), then rounded up. Previews are quicker, so check these against the live log only.
PER_READING, PER_LETTER, START = 900, 165, 5000

lock, engine = threading.Lock(), None


def load():
    global engine
    if engine is None:
        import onnxruntime
        # Its maker's usage reports stay off.
        onnxruntime.disable_telemetry_events()
        from kokoro_onnx import Kokoro
        options = onnxruntime.SessionOptions()
        # Vercel gives us one processor. More threads would only wait for each other, and that waiting used a third of the time.
        options.intra_op_num_threads = 1
        options.add_session_config_entry('session.intra_op.allow_spinning', '0')
        session = onnxruntime.InferenceSession(os.path.join(MODEL, 'model.onnx'), options, providers=['CPUExecutionProvider'])
        engine = Kokoro.from_session(session, os.path.join(MODEL, 'emma.bin'))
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


# Whole numbers from 100 up, also "12,500". From digits, the sounds of "hundred and" come out joined to the next word, and are easily swallowed.
LONG = re.compile(r'(?<![\d.,])(?:[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{2,8})(?!\d|[.,]\d)')


def worded(text):
    return LONG.sub(lambda number: in_words(int(number[0].replace(',', ''))), text)


def speak(text, bits=48):
    import lameenc
    import numpy
    sound, rate = load().create(LETTER_A.sub('eh', worded(text)), voice='bf_emma', speed=0.92, lang='en-gb')
    # A short rest at the end, because the app plays the sentences of a question one after the other.
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(bits), encoder.set_in_sample_rate(rate), encoder.set_channels(1), encoder.set_quality(5), encoder.silence()
    return bytes(encoder.encode((numpy.clip(numpy.append(sound, numpy.zeros(rate * 3 // 10)), -1, 1) * 32767).astype('<i2').tobytes()) + encoder.flush())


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
