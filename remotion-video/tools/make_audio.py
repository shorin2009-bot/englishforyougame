import json, wave, numpy as np, sys
T = json.load(open(sys.argv[1]))
SR = 44100
fps = T['fps']; NQ = 6
total = (T['intro'] + NQ*T['q'] + T['outro']) / fps
N = int(total*SR) + SR
mix = np.zeros(N)
rng = np.random.default_rng(1)
def env(n, a=0.005, d=0.2):
    t = np.arange(n)/SR
    return np.minimum(t/a, 1) * np.exp(-t/d)
def place(sig, sec, g=1.0):
    i = int(sec*SR); mix[i:i+len(sig)] += g*sig[:N-i]
def pop():
    n=int(.12*SR); t=np.arange(n)/SR
    f = 900*np.exp(-t*25)+300
    return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.002,.04)
def boing():
    n=int(.35*SR); t=np.arange(n)/SR
    f = 220+120*np.sin(2*np.pi*9*t)*np.exp(-t*6) + 200*np.exp(-t*8)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.003,.12)
def tick(hi=False):
    n=int(.08*SR); t=np.arange(n)/SR
    f = 1500 if hi else 1100
    return np.sin(2*np.pi*f*t)*env(n,.001,.025)
def ding():
    n=int(1.2*SR); t=np.arange(n)/SR
    s = sum(a*np.sin(2*np.pi*f*t) for f,a in [(1046.5,1),(1318.5,.6),(1568,.5),(2093,.25)])
    return s*env(n,.003,.35)/2
def whoosh():
    n=int(.4*SR); t=np.arange(n)/SR
    w = rng.standard_normal(n)
    # simple moving average lowpass sweeping
    out = np.convolve(w, np.ones(8)/8, 'same')
    e = np.sin(np.pi*t/t[-1])**2
    return out*e*.5
def sparkle():
    out = np.zeros(int(.6*SR))
    for k,f in enumerate([1568,1976,2349,2637,3136]):
        n=int(.25*SR); t=np.arange(n)/SR
        s=np.sin(2*np.pi*f*t)*env(n,.001,.07)
        i=int(k*.06*SR); out[i:i+n]+=s
    return out*.4

# music: C G Am F pluck arpeggio, 112 bpm
bpm=112; beat=60/bpm; eighth=beat/2
chords=[[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65]]
mel=[76,74,72,74,76,76,76,None, 74,74,74,None,76,79,79,None]
def note(m, dur, amp, dec):
    n=int(dur*SR); t=np.arange(n)/SR; f=440*2**((m-69)/12)
    s=np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)+.1*np.sin(6*np.pi*f*t)
    return s*env(n,.004,dec)
music=np.zeros(N)
t=0.0; step=0
while t < total:
    ch=chords[(step//8)%4]
    pat=[0,2,1,3,2,1,3,2]
    m=ch[pat[step%8]]
    s=note(m, .5, .14, .18); i=int(t*SR); music[i:i+len(s)]+=.14*s[:N-i]
    if step%8==0:
        b=note(ch[0]-24, 1.6, .2, .6); music[i:i+len(b)]+=.22*b[:N-i]
    if step%2==0:
        k=step//2
        mm=mel[k%16]
        if mm and (k//16)%2==1:
            s2=note(mm,.4,.1,.15); music[i:i+len(s2)]+=.07*s2[:N-i]
    # soft shaker on offbeats
    if step%2==1:
        n=int(.05*SR); sh=rng.standard_normal(n)*env(n,.002,.015); music[i:i+n]+=.03*sh[:N-i]
    t+=eighth; step+=1
fade=int(1.5*SR); end=int(total*SR)
music[end-fade:end]*=np.linspace(1,0,fade); music[end:]=0
mix += music

f2s=lambda fr: fr/fps
place(whoosh(), 0, .6); place(pop(), f2s(12), .8); place(boing(), f2s(35), .7); place(sparkle(), f2s(55), .6)
for q in range(NQ):
    S = T['intro'] + q*T['q']
    place(whoosh(), f2s(S), .5)
    place(pop(), f2s(S+T['objIn']+4), .7)
    place(boing(), f2s(S+T['catLand']), .7)
    for k,c in enumerate(T['count']): place(tick(k==2), f2s(S+c), .6)
    place(ding(), f2s(S+T['reveal']), .7)
    place(sparkle(), f2s(S+T['reveal']+3), .5)
O = T['intro'] + NQ*T['q']
place(whoosh(), f2s(O), .5)
for k in range(6): place(pop(), f2s(O+14+k*6), .5)
place(ding(), f2s(O+60), .6); place(sparkle(), f2s(O+62), .5)

mix = mix[:int(total*SR)]
mix = mix/np.max(np.abs(mix))*.85
pcm=(np.stack([mix,mix],1)*32767).astype('<i2')
w=wave.open(sys.argv[2],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
print('ok', total)
