"""MUZEYDƏ GECƏ — səslərin fiziki modelləmə ilə yaradılması (yalnız numpy).
Addım, qapı və metal: zərbədən titrəyən cismin modları; cırıltı: sürüşüb-ilişən sürtünmə; nəfəs, pıçıltı, qışqırıq:
boğaz mənbəyi + ağız boşluğunun formantları. Nəticə snd.bin (IMA ADPCM, 24 kHz, mono) və snd.json-a yazılır.
İşlətmək: py -3 make_sounds.py [wav qovluğu]"""
import json, os, sys, wave
import numpy as np

SR = 24000
R = np.random.default_rng(7)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = {}
sec = lambda s: int(s * SR)
tt = lambda n: np.arange(n) / SR
noise = lambda n: R.standard_normal(n)
U = lambda a, b: float(R.uniform(a, b))


def shape(x, gain, win=512, hop=128):
    """Zamanla dəyişən spektral filtr: gain(t, f) -> güclənmə"""
    n = len(x); w = np.hanning(win + 1)[:-1]; y = np.zeros(n + 2 * win); z = np.concatenate([np.zeros(win), x, np.zeros(win)])
    idx = np.arange(0, n + win, hop); f = np.fft.rfftfreq(win, 1 / SR); fr = np.stack([z[i:i + win] * w for i in idx])
    t = np.clip((idx - win / 2) / SR, 0, n / SR)[:, None]; F = np.fft.irfft(np.fft.rfft(fr) * gain(t, f[None, :]), win) * w
    for i, q in zip(idx, F): y[i:i + win] += q
    return y[win:win + n] / (win / hop * .375)


def filt(x, g):
    """Sabit filtr"""
    n = len(x) * 2; return np.fft.irfft(np.fft.rfft(x, n) * g(np.fft.rfftfreq(n, 1 / SR)), n)[:len(x)]


lp = lambda f0, k=2: (lambda f: 1 / (1 + (f / f0) ** 2) ** k)
hp = lambda f0, k=2: (lambda f: (f / f0) ** (2 * k) / (1 + (f / f0) ** (2 * k)))
bp = lambda f0, q=1.: (lambda f: 1 / np.sqrt(1 + q * q * (np.maximum(f, 1) / f0 - f0 / np.maximum(f, 1)) ** 2))


def modal(fs, ds, am, n, spread=0.):
    t = tt(n); y = np.zeros(n)
    for f, d, a in zip(fs, ds, am):
        if f < SR * .46: y += a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + (U(0, 6.28) if spread else 0))
    return y


def put(y, x, at, g=1.):
    i = sec(at); m = min(len(x), len(y) - i)
    if m > 0: y[i:i + m] += x[:m] * g
    return y


fit = lambda x, n: np.pad(x[:n], (0, max(0, n - len(x))))


def ad(n, a, d):
    t = tt(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)


def curve(n, pts):
    p = np.array(pts, float); return np.interp(np.linspace(0, 1, n), p[:, 0], p[:, 1])


def smooth(n, hz, amp=1.):
    """Yavaş təsadüfi dəyişmə"""
    k = max(4, int(n / SR * hz) + 4); return np.interp(np.linspace(0, k - 1, n), np.arange(k), R.standard_normal(k)) * amp


def glottis(f0, jit=.01, shim=.06, oq=.62):
    """Səs tellərinin axını (LF tipli impulslar), hər dövr bir az fərqli"""
    n = len(f0); f = f0 * (1 + smooth(n, 60, jit) + smooth(n, 9, jit)); ph = np.cumsum(f) / SR; c = np.floor(ph).astype(int); p = ph - c
    a = 1 + R.standard_normal(c[-1] + 2)[c] * shim; g = np.where(p < oq, np.sin(np.pi * p / oq) ** 2 * (p / oq) ** .6, 0) * a
    return np.diff(g, prepend=0) * SR / f0 * .25


def tract(F, B, A, tilt=0.):
    """Formantlar: F siyahısındakı hər element rəqəm və ya t-dən funksiyadır"""
    def g(t, f):
        s = 0
        for Fi, Bi, Ai in zip(F, B, A): c = Fi(t) if callable(Fi) else Fi; s = s + Ai / np.sqrt(1 + ((f - c) / (Bi / 2)) ** 2)
        return s * (1 + f / 1000) ** -tilt
    return g


def fric(n, rate, modes, wob=.12):
    """Sürüşmə-ilişmə: impulslar qatarı cismin modlarını titrədir. rate(0..1) Hz"""
    x = np.zeros(n); p = 0.
    while p < n:
        r = rate(p / n) * (1 + R.standard_normal() * wob); a = .5 + R.random() * .7; i = int(p); x[i:i + 5] += a * np.array([1, .6, -.5, -.7, -.3])[:max(0, min(5, n - i))]; p += SR / max(4, r)
    ir = modal(*modes, sec(.16), 1); m = len(x) + len(ir); return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:n]


def early(y, taps=((.011, .4), (.019, .3), (.031, .24), (.047, .16)), tail=0.):
    z = np.concatenate([y, np.zeros(sec(tail))]); o = z.copy()
    for d, g in taps: k = sec(d); o[k:] += z[:-k] * g
    return o


def save(name, y, peak=.9, loop=False, fade=.012):
    y = np.asarray(y, float); y = y - y.mean()
    if loop:
        k = sec(.8); w = np.linspace(0, 1, k); h = y[:k] * np.sqrt(w) + y[-k:] * np.sqrt(1 - w); y = np.concatenate([h, y[k:-k]])
    else:
        k = sec(fade); y[-k:] *= np.linspace(1, 0, k) ** 2
    OUT[name] = (y / (np.abs(y).max() + 1e-9) * peak, loop)


sat = lambda x, k=2.: np.tanh(x * k) / np.tanh(k)
norm = lambda x: x / (np.abs(x).max() + 1e-9)


# ---------- addımlar ----------
def step(kind):
    n = sec(.34); y = np.zeros(n)
    def hit(g, hard):
        m = sec(.2)
        if kind == 'hard':
            f = np.concatenate([R.uniform(140, 420, 5), R.uniform(500, 2200, 12), R.uniform(2300, 5200, 10)]); b = modal(f, .035 * (300 / f) ** .55 + .002, R.uniform(.3, 1, 27) * (f / 300) ** -.45 * hard, m, 1)
            return g * (b * .3 + filt(noise(m), bp(1500, .5)) * ad(m, .001, .006) * .7 * hard + modal([U(66, 88)], [.03], [1.3], m))
        if kind == 'wood':
            f = np.concatenate([R.uniform(75, 210, 5), R.uniform(230, 900, 10)]); b = modal(f, .075 * (150 / f) ** .5, R.uniform(.4, 1, 15) * (f / 150) ** -.5, m, 1)
            return g * (b * .5 + filt(noise(m), bp(750, .6)) * ad(m, .001, .012) * .5 * hard)
        return g * (filt(noise(m), lp(330)) * ad(m, .006, .03) * 1.7 + modal([U(58, 76)], [.028], [1.], m) + filt(noise(m), bp(2600, .7)) * ad(m, .012, .035) * .1)
    put(y, hit(1, 1.), 0); put(y, hit(.55, .7), U(.075, .11)); sc = sec(.13)
    put(y, filt(noise(sc), bp(3000 if kind == 'hard' else 1700, .8)) * np.hanning(sc) * smooth(sc, 90, .5) * (.1 if kind != 'soft' else .06), U(.06, .1)); return y


def big_step():
    n = sec(.6); y = np.zeros(n); m = sec(.4); put(y, modal([48, 63, 97, 151], [.12, .08, .05, .03], [1.4, 1, .5, .3], m) + filt(noise(m), lp(210)) * ad(m, .004, .06) * 2, 0)
    for _ in range(int(R.integers(2, 5))): f = R.uniform(900, 3400, 5); put(y, modal(f, [.006] * 5, R.uniform(.2, .6, 5), sec(.05)), U(.03, .24), .5)   # oynaqların şaqqıltısı
    q = sec(.22); put(y, filt(noise(q), bp(1300, .7)) * np.hanning(q) * np.abs(smooth(q, 60)) * .3, .14); y = norm(y); return y + filt(sat(y, 6), bp(230, .8)) * .5


# ---------- ağac və metal ----------
WOOD = ([190, 260, 390, 540, 760, 1040, 1420, 1900, 2600], [.03, .03, .025, .02, .016, .012, .009, .006, .004], [.6, 1, .9, .8, .9, .6, .45, .3, .2])
def creak(d, r0, r1, bend):
    n = sec(d); k = U(.85, 1.2); y = fric(n, lambda u: np.interp(u, [0, .3, .7, 1], [r0, r0 * bend, r1, r1 * .5]), ([f * k for f in WOOD[0]], WOOD[1], WOOD[2]), .07)
    return early(y * curve(n, [(0, 0), (.06, 1), (.35, .55), (.55, 1), (.9, .7), (1, 0)]) * (1 + smooth(n, 14, .3)))
def slam():
    n = sec(1.7); y = np.zeros(n); f = np.concatenate([R.uniform(48, 130, 7), R.uniform(140, 520, 14), R.uniform(520, 1700, 12)]); put(y, modal(f, .2 * (70 / f) ** .6, R.uniform(.5, 1, 33) * (f / 70) ** -.45, sec(1.2), 1), 0, .5)
    m = sec(.5); put(y, filt(noise(m), lp(900, 1)) * ad(m, .001, .03) * 2, 0); put(y, modal(R.uniform(1700, 4200, 9), [.05] * 9, R.uniform(.1, .3, 9), sec(.3), 1), .012, .5)
    for d, g in ((.09, .4), (.16, .3), (.27, .2)): put(y, filt(y[:sec(.8)].copy(), lp(700 - d * 900)), d, g)
    return y
def knock(k):
    n = sec(1.5); y = np.zeros(n)
    for i, a in enumerate((0, .27, .53) if k == 0 else (0, .38, .62, .8)): f = R.uniform(95, 900, 16); put(y, modal(f, .05 * (150 / f) ** .4, R.uniform(.5, 1, 16) * (f / 150) ** -.5, sec(.3)) + filt(noise(sec(.3)), bp(620, .5)) * ad(sec(.3), .0006, .008) * 1.6, a, U(.8, 1.1))
    return early(y)
METAL = np.array([83, 131, 178, 242, 311, 398, 487, 612, 748, 911, 1130, 1388, 1702, 2090, 2610, 3180])
def gate(d):
    n = sec(d); k = U(.9, 1.1); ir = modal(METAL * k, .5 * (100 / METAL) ** .35, R.uniform(.4, 1, 16) * (METAL / 100) ** -.3, sec(1.1), 1); x = fric(n, lambda u: 34 + 26 * np.sin(u * 7) + 10 * np.sin(u * 23), WOOD, .25) * curve(n, [(0, 0), (.1, 1), (.8, .8), (.85, 0), (1, 0)]) + noise(n) * .02
    m = n + len(ir); y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:n]; return norm(y) * .7 + put(np.zeros(n), norm(slam()), d * .84, .9)
def metalhit():
    n = sec(1.6); f = METAL * U(1.2, 1.7); return early(modal(f, .55 * (100 / f) ** .3, R.uniform(.3, 1, 16), n, 1) + filt(noise(n), bp(2500, .5)) * ad(n, .0005, .01) * 3)
def bell(f0, d, n):
    r = np.array([.5, 1, 1.19, 1.5, 2, 2.51, 3.01, 4.1, 5.4]); return modal(f0 * r, d / r ** .7, [.5, 1, .55, .4, .6, .3, .25, .15, .08], n)
def phone():
    n = sec(3.4); y = np.zeros(n); t = 0
    while t < 2.: put(y, bell(1050 if int(t * 22) % 2 else 1290, .5, sec(.9)), t, U(.7, 1)); t += 1 / 22
    return y + filt(noise(n), bp(3000, .6)) * np.where(tt(n) < 2., .05, 0)
def musicbox():
    n = sec(8.); y = np.zeros(n); t = .1
    for i, m in enumerate([76, 0, 83, 81, 79, 0, 78, 76, 0, 75, 0, 78, 71, 0, 0, 74, 76, 0, 79, 78, 76, 0, 75, 71]):
        if m: f = 440 * 2 ** ((m - 69) / 12) * (1 + U(-.004, .004)); r = np.array([1, 2.76, 5.4, 8.9]); put(y, modal(f * r, [1.1, .3, .1, .04], [1, .3, .16, .1], sec(2.4)) + filt(noise(sec(2.4)), hp(3000)) * ad(sec(2.4), .0003, .003) * .1, t, U(.7, 1))
        t += .27 + i * .0035
    return y
def clockgong():
    n = sec(6); y = np.zeros(n)
    for a in (0, 1.9, 3.8): put(y, bell(196, 2.2, sec(2.6)) + filt(noise(sec(2.6)), bp(900, .7)) * ad(sec(2.6), .0005, .01), a)
    return y
def gramophone():
    n = sec(8.); y = np.zeros(n); t = 0
    for ch, d in (((57, 60, 64), 1.), ((56, 59, 64), 1.), ((55, 60, 63), 1.), ((54, 57, 62), 1.), ((53, 57, 60), 1.), ((52, 56, 59), 1.), ((57, 60, 64), 1.6)):
        for m in ch: k = sec(d * 1.05); f = 440 * 2 ** ((m - 69) / 12) * (1 + .006 * np.sin(2 * np.pi * .9 * (tt(k) + t))) ; put(y, filt(glottis(f, .002, .02, .5), lp(1500)) * curve(k, [(0, 0), (.1, 1), (.8, .8), (1, 0)]), t, .5)
        t += d
    y = filt(sat(norm(y), 2.2), lambda f: bp(1100, .6)(f) * hp(280)(f)); c = np.zeros(n); i = R.integers(0, n, 260); c[i] = R.standard_normal(260) * .5; return norm(y) + filt(c, bp(2600, .5)) * .8 + filt(noise(n), hp(1800)) * .022


# ---------- boğaz: nəfəs, pıçıltı, qışqırıq ----------
VOW = dict(a=(760, 1250, 2600), o=(480, 880, 2500), u=(340, 760, 2300), i=(300, 2250, 3000), e=(520, 1800, 2550), h=(620, 1500, 2600))
def breath(d_in, d_out, dark=1., rasp=0.):
    n = sec(d_in + d_out + .5); g = curve(n, [(0, 0), (.12, .7), (d_in / (n / SR), .55), (d_in / (n / SR) + .06, 0), (d_in / (n / SR) + .16, 0), (d_in / (n / SR) + .24, 1), (.8, .45), (1, 0)]); k = d_in / (n / SR)
    F = lambda a, b: (lambda t: np.where(t / (n / SR) < k + .1, a, b)); y = shape(noise(n), tract([F(900 * dark, 560 * dark), F(1900 * dark, 1350 * dark), F(3300, 2700)], [420, 520, 900], [1, .7, .3], .4))
    y = y * g * (1 + smooth(n, 28, .22))
    if rasp: y = y * (1 - rasp + rasp * np.abs(glottis(np.full(n, 31.) + smooth(n, 5, 4), .12, .3, .5)) * 1.6)
    return y
def whisper():
    n = sec(2.5); y = np.zeros(n); t = .05
    while t < 2.1:
        d = U(.09, .2); m = sec(d); a, b = VOW['aeiou'[int(R.integers(5))]], VOW['aeiou'[int(R.integers(5))]]; mk = lambda p, q: (lambda x: p + (q - p) * np.clip(x / d, 0, 1))
        put(y, shape(noise(m), tract([mk(p, q) for p, q in zip(a, b)], [150, 210, 330], [.8, 1, .6], .1)) * np.hanning(m) ** .7, t, U(.6, 1));
        if R.random() < .75: s = sec(U(.05, .11)); put(y, filt(noise(s), bp(U(4200, 7000), 1.4)) * np.hanning(s), t + d - .02, U(.25, .5))
        t += d + U(.02, .07) + (.18 if R.random() < .2 else 0)
    return y
def throat(f0, n, vow, jit=.03, rough=0., nz=.15, tilt=.2, k=1.6, scale=1.):
    s = glottis(f0, jit, .15);
    if rough: s = s * (1 + rough * np.sign(np.sin(np.cumsum(f0 / 2 + smooth(n, 12, 6)) / SR * 2 * np.pi)) * .6 + smooth(n, 70, rough * .5))
    s = norm(s) + noise(n) * nz; V = [np.array(VOW[v]) * scale for v in vow]; q = np.linspace(0, n / SR, len(V)); F = [(lambda t, j=j: np.interp(t, q, [v[j] for v in V])) for j in range(3)]
    return norm(sat(norm(shape(s, tract(F, [130, 170, 300], [1, .8, .5], tilt))), k))
def screech(d, seed):
    n = sec(d); u = np.linspace(0, 1, n); f = curve(n, [(0, 190), (.12, 720), (.4, 930), (.7, 760), (1, 240)]) * (1 + .05 * np.sin(u * d * 2 * np.pi * U(24, 31))); e = curve(n, [(0, 0), (.04, 1), (.7, .85), (1, 0)])
    a = throat(f, n, 'aea', .035, .9, .35, .0, 2.6, 1.05); b = throat(f * .503, n, 'oao', .05, .6, .3, .1, 2.6, .85); c = throat(f * 1.49, n, 'iai', .05, .5, .3, .0, 2., 1.1); low = throat(np.full(n, 58.), n, 'oa', .1, .8, .4, .3, 2.5, .7)
    return early((a + b * .8 + c * .5 + low * .55) * e, ((.007, .5), (.017, .4), (.029, .3)))
def growl(d):
    n = sec(d); f = curve(n, [(0, 44), (.3, 66), (.6, 58), (1, 38)]) + smooth(n, 7, 4); return (throat(f, n, 'uoau', .14, .9, .3, .25, 2.4, .72) + fit(breath(d * .3, d * .7 - .5, .7), n) * .5) * curve(n, [(0, 0), (.15, 1), (.7, .9), (1, 0)])
def clicks(k):
    """Dinləyənin səsi: boğazdan gələn şaqqıltılar, sürətlənib yavaşıyır"""
    n = sec([1.5, 2., 1.2][k]); y = np.zeros(n); t = .03
    while t < n / SR - .2:
        u = t / (n / SR); f0 = U(820, 1000) * (1 + .3 * np.sin(u * 5 + k)); m = sec(.06); c = modal([f0, f0 * 1.83, f0 * 2.9, f0 * .47], [.007, .005, .003, .012], [1, .7, .4, .6], m) + filt(noise(m), bp(2600, 1)) * ad(m, .0003, .0025) * 1.2; put(y, c, t, U(.6, 1)); t += np.interp(u, [0, .35, .7, 1], [[.13, .045, .04, .12], [.2, .09, .035, .06], [.06, .035, .05, .16]][k]) * U(.85, 1.2)
    return early(y, ((.006, .5), (.013, .4), (.027, .3))) + fit(breath(.4, n / SR - .9 + .02, .75), n) * .1
def sniff():
    n = sec(1.7); y = np.zeros(n)
    for a, d in ((0, .2), (.28, .17), (.52, .22), (.98, .5)): m = sec(d); put(y, shape(noise(m), tract([1200, 2600, 4300], [500, 700, 1200], [.7, 1, .7])) * curve(m, [(0, 0), (.6, 1), (1, 0)]) * (1 + smooth(m, 60, .3)), a)
    return y
def sob():
    n = sec(3.); y = np.zeros(n)
    for a, f, d in ((0, 430, .55), (.7, 400, .35), (1.1, 385, .32), (1.5, 415, .8)): m = sec(d); put(y, throat(curve(m, [(0, f * .9), (.2, f * 1.12), (1, f * .72)]) * (1 + .02 * np.sin(tt(m) * 38)), m, 'uau', .012, 0, .12, .8, .9, 1.12) * np.hanning(m) ** .6, a)
    m = sec(.6); put(y, shape(noise(m), tract([1000, 2300, 3500], [500, 600, 900], [1, .8, .4])) * np.hanning(m) * .5, 2.35); return y
def giggle():
    n = sec(1.7); y = np.zeros(n)
    for i in range(8): m = sec(.12); f = (480 + (i % 2) * 40 - i * 14) * U(.97, 1.03); put(y, (throat(curve(m, [(0, f * 1.08), (1, f * .86)]), m, 'ei', .012, 0, .3, .6, .9, 1.2)) * curve(m, [(0, 0), (.12, 1), (.6, .5), (1, 0)]), i * .165 + U(0, .02), 1 - i * .07)
    return y
def gasp():
    n = sec(.8); return shape(noise(n), tract([lambda t: 700 + t * 900, lambda t: 1700 + t * 900, 3400], [330, 420, 800], [1, .9, .5])) * curve(n, [(0, 0), (.45, 1), (.55, .2), (1, 0)]) + put(np.zeros(n), throat(np.linspace(300, 520, sec(.3)), sec(.3), 'ae', .02, .2, .5, .5, 1., 1.05) * np.hanning(sec(.3)), .05, .35)


# ---------- mühit ----------
def ambience():
    n = sec(12.8); y = filt(noise(n), lp(85, 1)) * (1 + smooth(n, .5, .3)) * 2.4; y = norm(y) * .8 + norm(shape(noise(n), lambda t, f: bp_t(t, f, 330 + 130 * np.sin(t * .9) + 60 * np.sin(t * 2.3), 7))) * (.35 + .2 * smooth(n, .6)) + norm(shape(noise(n), lambda t, f: bp_t(t, f, 610 + 170 * np.sin(t * .7 + 1), 11))) * .16 * (1 + smooth(n, .8, .6))
    return y + .05 * np.sin(2 * np.pi * 50 * tt(n)) + .03 * np.sin(2 * np.pi * 100 * tt(n))
bp_t = lambda t, f, c, q: 1 / np.sqrt(1 + q * q * (np.maximum(f, 1) / c - c / np.maximum(f, 1)) ** 2)
def rumble():
    n = sec(4.5); y = filt(noise(n), lp(95, 2)) * curve(n, [(0, 0), (.08, 1), (.2, .5), (.35, .8), (.6, .35), (1, 0)]) * (1 + smooth(n, 9, .5)); y = norm(filt(y, hp(42))); return y + filt(sat(y, 5), bp(170, .8)) * .5
def drone():
    """Gərginlik: yaylı alətlərin yavaş, dissonans titrəyişi"""
    n = sec(8.8); y = np.zeros(n)
    for f in (110, 116.5, 164.8, 174.6, 233.1): m = f * (1 + .004 * np.sin(2 * np.pi * U(.2, .5) * tt(n) + U(0, 6))) + smooth(n, 5, f * .003); y += norm(filt(glottis(m, .002, .05, .85) + noise(n) * .02, lambda q: 1 / (1 + (q / (f * 5)) ** 2))) * (.7 + smooth(n, .7, .3))
    return y
def drip():
    n = sec(.8); y = np.zeros(n)
    for a, f, g in ((0, 780, 1), (.055, 1240, .5), (.17, 960, .28)): m = sec(.12); t = tt(m); put(y, np.sin(2 * np.pi * (f * t + f * 1.9 * t * t)) * np.minimum(1, t / .002) * np.exp(-t / .022), a, g)
    return early(y, ((.043, .45), (.083, .3), (.14, .2), (.21, .12)))
def heart():
    n = sec(.75); y = np.zeros(n)
    for a, f, g in ((0, 52, 1), (.24, 66, .7)): m = sec(.25); t = tt(m); put(y, np.sin(2 * np.pi * (f * t - f * .5 * t * t)) * ad(m, .008, .05) + filt(noise(m), lp(120)) * ad(m, .006, .03) * .9, a, g)
    return norm(y) + filt(sat(norm(y), 7), bp(210, .9)) * .55
def flicker():
    n = sec(1.1); y = np.zeros(n); t = 0
    while t < .9: m = sec(.03); put(y, filt(noise(m), bp(4300, .6)) * ad(m, .0003, .004) + modal(R.uniform(2200, 6000, 4), [.006] * 4, [.4] * 4, m), t, U(.3, 1)); t += U(.02, .14)
    h = np.sign(np.sin(2 * np.pi * 100 * tt(n))) * .5 + np.sin(2 * np.pi * 200 * tt(n)); return y + filt(h, hp(500, 1)) * (smooth(n, 14) > .1) * .5
def drag():
    n = sec(2.3); return norm(filt(noise(n), bp(480, .6)) * np.abs(smooth(n, 38)) * 1.4 + fric(n, lambda u: 38 + 24 * np.sin(u * 9), WOOD, .4) * .12 + filt(noise(n), lp(150)) * 1.5) * curve(n, [(0, 0), (.15, 1), (.5, .5), (.65, 1), (1, 0)])
def sting():
    """Qəfil qorxutma: yaylı alətlər klasteri + zərbə + qışqırıq"""
    n = sec(2.2); y = np.zeros(n)
    for f in (196, 207.6, 293.7, 311, 440, 466, 659, 698, 988): m = sec(2.); y[:m] += norm(glottis(f * (1 + .012 * np.sin(2 * np.pi * U(5, 7.5) * tt(m))) * curve(m, [(0, .96), (.05, 1.01), (1, 1.03)]), .004, .1, .8) + noise(m) * .06) * curve(m, [(0, 0), (.006, 1), (.3, .7), (1, 0)])
    y = norm(filt(y, hp(170))); put(y, norm(slam()), 0, 1.1); put(y, norm(screech(1.3, 1)), .02, 1.05); return sat(y, 1.3)
def click():
    n = sec(.09); return modal([1850, 2900, 4300, 620], [.004, .003, .002, .009], [1, .7, .5, .5], n) + put(np.zeros(n), modal([1500, 3300, 5100], [.005, .003, .002], [.8, .6, .4], sec(.04)), .028)
def clunk(d=.5):
    n = sec(d); y = modal([112, 187, 420, 760, 1340, 2210, 3400], [.07, .06, .045, .05, .04, .025, .012], [1, .8, .6, .5, .4, .3, .2], n) + filt(noise(n), bp(1700, .5)) * ad(n, .0004, .007) * 2; return early(y + put(np.zeros(n), y, .11, .45))
def paper():
    n = sec(.55); return filt(noise(n), bp(4200, .5)) * np.abs(smooth(n, 75)) ** 1.6 * np.hanning(n)
def cloth():
    n = sec(.7); y = fit(norm(creak(.6, 26, 70, 1.5)) * .5, n); return y + put(np.zeros(n), norm(slam())[:sec(.3)], .42, .45) + filt(noise(n), bp(1500, .5)) * np.hanning(n) * np.abs(smooth(n, 30)) * .12
def fall():
    n = sec(1.); y = np.zeros(n)
    for a, g in ((0, 1), (.13, .7), (.31, .35)): m = sec(.4); put(y, modal([52, 78, 121, 180], [.07, .05, .04, .03], [1.2, 1, .7, .4], m) + filt(noise(m), lp(420)) * ad(m, .003, .035) * 1.8, a, g)
    return y
def power(up):
    n = sec(2.4); f = curve(n, [(0, 20), (.5, 47), (1, 50)] if up else [(0, 50), (.25, 40), (1, 9)]); p = np.cumsum(f) / SR * 2 * np.pi; y = sum(np.sin(p * k) / k ** .8 for k in (1, 2, 3, 4, 6, 8, 12)) * curve(n, [(0, .1), (.5, 1), (.8, .8), (1, 0)] if up else [(0, 1), (.4, .5), (1, 0)]); return norm(y) * .7 + put(np.zeros(n), norm(clunk()), .02, .9) + (put(np.zeros(n), norm(flicker()), .7, .35) if up else 0)
def alarm():
    n = sec(6.8); f = 420 + 330 * (.5 - .5 * np.cos(2 * np.pi * tt(n) / 3.)) ; p = np.cumsum(f) / SR; y = filt(sat(np.sin(2 * np.pi * p) + .5 * np.sin(4 * np.pi * p) + .3 * np.sin(6 * np.pi * p), 1.8), bp(900, .5)); return y + filt(noise(n), bp(1200, .8)) * .04
def buzzer():
    n = sec(1.1); p = tt(n) * 98; return filt(np.sign(np.sin(2 * np.pi * p)) * (1 + .3 * np.sin(2 * np.pi * 49 * tt(n))), bp(850, .5)) * curve(n, [(0, 0), (.02, 1), (.9, 1), (1, 0)])
def beep(f, d=.13): n = sec(d); return (np.sin(2 * np.pi * f * tt(n)) + .25 * np.sin(6 * np.pi * f * tt(n))) * curve(n, [(0, 0), (.06, 1), (.8, 1), (1, 0)])
def win():
    n = sec(5.); y = np.zeros(n)
    for a, m in ((0, 57), (.02, 64), (.8, 60), (1.6, 64), (2.4, 69), (2.42, 57)): f = 440 * 2 ** ((m - 69) / 12); put(y, modal(f * np.arange(1, 8), 1.6 / np.arange(1, 8) ** .7, 1 / np.arange(1, 8) ** 1.3, sec(2.5)), a)
    return y
def lose(): n = sec(4.); return fit(norm(rumble()), n) + norm(filt(sum(glottis(np.linspace(f, f * .82, n), .003, .05, .85) for f in (110, 116.5, 146.8)), lp(700))) * curve(n, [(0, 0), (.1, 1), (1, 0)]) * .6
def radio(): n = sec(.3); return filt(noise(n), bp(1900, .8)) * curve(n, [(0, 0), (.05, 1), (.5, .4), (1, 0)]) + put(np.zeros(n), beep(1050, .07), .2, .4)


def build():
    for i in range(6): save(f'hard{i}', step('hard'), .8)
    for i in range(5): save(f'wood{i}', step('wood'), .8)
    for i in range(5): save(f'soft{i}', step('soft'), .8)
    for i in range(4): save(f'lstep{i}', big_step())
    for i, a in enumerate(((1.5, 24, 60, 1.7), (1.1, 48, 105, 1.3), (1.9, 15, 38, 2.3))): save(f'creak{i}', creak(*a), .8)
    for i in range(3): save(f'click{i}', clicks(i), .85)
    for i in range(2): save(f'knock{i}', knock(i)); save(f'whisper{i}', whisper(), .8); save(f'screech{i}', screech((1.7, 1.3)[i], i)); save(f'growl{i}', growl((1.9, 1.5)[i])); save(f'lbreath{i}', breath((.9, 1.1)[i], 1.3, .66, .6), .8)
    S = dict(slam=slam(), gate=gate(3.2), metal=metalhit(), phone=phone(), mbox=musicbox(), clock=clockgong(), gram=gramophone(), breath=breath(.7, 1.0), sniff=sniff(), sob=sob(), giggle=giggle(), gasp=gasp(), rumble=rumble(), drip=drip(), heart=heart(), flick=flicker(), drag=drag(), sting=sting(), torch=click(), clunk=clunk(), paper=paper(), closet=cloth(), fall=fall(), pon=power(1), poff=power(0), buzz=buzzer(), key=beep(1240), ok=np.concatenate([beep(1240), beep(1660, .25)]), win=win(), lose=lose(), radio=radio())
    for k, v in S.items(): save(k, v)
    save('amb', ambience(), .8, True); save('drone', drone(), .8, True); save('alarm', alarm(), .8, True)


STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767]
NEXT = [-1, -1, -1, -1, 2, 4, 6, 8]
def adpcm(y):
    q = (np.clip(y, -1, 1) * 32767).astype(int).tolist(); q += [0] * (len(q) & 1); p, i, o, lo = 0, 30, bytearray(), 0
    for k, v in enumerate(q):
        d = v - p; c = 0; st = STEP[i]
        if d < 0: c = 8; d = -d
        e = st >> 3
        if d >= st: c |= 4; d -= st; e += st
        if d >= st >> 1: c |= 2; d -= st >> 1; e += st >> 1
        if d >= st >> 2: c |= 1; e += st >> 2
        p = max(-32768, min(32767, p - e if c & 8 else p + e)); i = max(0, min(88, i + NEXT[c & 7]))
        if k & 1: o.append(lo | c << 4)
        else: lo = c
    return bytes(o)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    build(); idx, blob = {}, b''
    for k, (y, loop) in OUT.items():
        b = adpcm(y); idx[k] = [len(blob), len(b)] + ([1] if loop else []); blob += b; f = np.fft.rfftfreq(len(y), 1 / SR); m = np.abs(np.fft.rfft(y)) ** 2
        print(f'{k:9s} {len(y) / SR:5.2f}s rms {np.sqrt((y ** 2).mean()):.3f} centroid {(f * m).sum() / m.sum():6.0f} Hz nan={bool(np.isnan(y).any())}')
        if len(sys.argv) > 1:
            with wave.open(os.path.join(sys.argv[1], k + '.wav'), 'wb') as w: w.setparams((1, 2, SR, 0, 'NONE', '')); w.writeframes((y * 32767).astype('<i2').tobytes())
    open(os.path.join(HERE, 'snd.bin'), 'wb').write(blob); json.dump(idx, open(os.path.join(HERE, 'snd.json'), 'w'), separators=(',', ':')); print('cəmi', len(blob) // 1024, 'KB', len(idx), 'səs')
