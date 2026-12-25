import wave,numpy as np
def ld(f):
  w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.,w.getframerate()
for n in('snd','sndh'):
  x,sr=ld(f'/tmp/work/{n}.wav')
  def bands(a,b):
    s=x[int(a*sr):int(b*sr)];F=np.abs(np.fft.rfft(s*np.hanning(len(s))))**2;f=np.fft.rfftfreq(len(s),1/sr);r=[10*np.log10(F[(f>c/1.41)&(f<c*1.41)].sum()+1e-9) for c in(31,63,125,250,500,1000,2000,4000)];m=max(r);return [round(v-m) for v in r]
  s=x[int(3*sr):int(4.8*sr)];e=np.convolve(np.abs(s),np.ones(200)/200,'same')[::50];e=e/e.mean()-1;E=np.abs(np.fft.rfft(e))/len(e)*2;f=np.fft.rfftfreq(len(e),50/sr);R=lambda a,b:np.sqrt((x[int(a*sr):int(b*sr)]**2).mean()).round(3)
  print(n,'idle 31..4k',bands(3,4.8),'full gas',bands(19.5,21.5),'swing 7/14/28 Hz',[round(float(E[(f>c-1)&(f<c+1)].max()),2) for c in(7,14,28)],'loudness crank/idle/rev/drive/lift',R(.2,.7),R(3,4.8),R(9,9.8),R(20,21.8),R(23,24))
