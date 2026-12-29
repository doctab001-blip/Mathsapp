"""Records the Short Lessons and the most common question sentences in Emma's voice, into voice/emma-1/. It makes only the recordings that are missing.

Run: sh api/_voice/get.sh && pip install -r requirements.txt && python3 api/_voice/record.py
Phone apps that are already installed ask for recordings by name, so this never removes any. "record.py tidy" removes those that nothing uses.
If Emma's own way of reading changes, give the folder a new number here and in sound.js, because browsers keep a recording for 30 days.
"""
import json
import os
import subprocess
import sys
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../voice/emma-1')
sys.path.insert(0, os.path.join(HERE, '..'))
import voice  # noqa: E402


def record(job):
    name, text = job
    path = os.path.join(OUT, name)
    with open(path + '.part', 'wb') as file:
        file.write(voice.speak(text, 32))
    os.replace(path + '.part', path)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    texts = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'texts.js')]))
    for name in set(os.listdir(OUT)) - set(texts) if 'tidy' in sys.argv else ():
        os.remove(os.path.join(OUT, name))
    missing = [job for job in texts.items() if not os.path.exists(os.path.join(OUT, job[0]))]
    print(len(texts), 'texts,', len(missing), 'to record')
    with Pool() as pool:
        for done, _ in enumerate(pool.imap_unordered(record, missing, 8), 1):
            if done % 500 == 0:
                print(done, flush=True)
