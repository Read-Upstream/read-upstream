# Rebuilds public/video/how-a-club-works.mp4 from scripts/how-a-club-works-video.html and the clips in scripts/voice/.
# Needs `npx next start -p 3123` running and /tmp/css.txt holding the current CSS chunk href. Paths below point at a scratch dir; adjust.
# usage: python3 make.py CLIPDIR EXT  -> builds timeline, records video, mixes audio into out.mp4
import sys, json, subprocess, re
clipdir, ext = sys.argv[1], sys.argv[2]
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).decode())
c=[dur(f'{clipdir}/c{i}.{ext}') for i in range(10)]
html=open('/home/user/read-upstream/scripts/how-a-club-works-video.html').read()
def words(sid):
    m=re.search(r'id="%s".*?<p class="sub[^>]*>(.*?)</p>'%sid, html, re.S); return len(re.sub('<[^>]+>','',m.group(1)).split())
PAUSE=3.0  # Jordan, 9 Dec: three-second pauses after each point
def read(sid, extra=0): return PAUSE
T=[]; at=[]  # scene starts, clip (index, time)
t=0.0
T.append(t); at.append((0,t+0.6)); t+=0.6+c[0]+1.2
T.append(t); at.append((1,t+0.8)); r=read('s1'); at.append((2,t+0.8+c[1]+r)); late=t+0.8+c[1]+r-0.3; t+=0.8+c[1]+r+c[2]+PAUSE
T.append(t); at.append((3,t+0.8)); t+=0.8+c[3]+read('s2')
for sid,ci in (('s3',4),('s4',5)):
    T.append(t); at.append((ci,t+0.8)); t+=0.8+c[ci]+read(sid)
T.append(t); at.append((6,t+0.8)); t+=max(0.8+c[6]+read('s5'),1+5*0.8+1.0)
for sid,ci in (('s6',7),('s7',8)):
    T.append(t); at.append((ci,t+0.8)); t+=0.8+c[ci]+read(sid)
T.append(t); at.append((9,t+0.8)); t+=0.8+c[9]+3.0
total=t
json.dump({'T':[round(x,2) for x in T],'late':round(late,2),'total':round(total,2),'at':at},open('/home/user/scratch/v5/timing.json','w'))
print(json.load(open('/home/user/scratch/v5/timing.json')))
subprocess.check_call(['node','/home/user/scratch/v5/rec.js'])
start=float(open('/home/user/scratch/v5/start.txt').read())
import glob; webm=sorted(glob.glob('/home/user/scratch/v5/rec/*.webm'))[-1]
inputs=['-ss',str(start),'-t',str(total),'-i',webm]
filt=[];labels=''
for k,(ci,tt) in enumerate(at):
    inputs+=['-i',f'{clipdir}/c{ci}.{ext}']
    filt.append(f'[{k+1}:a]adelay={int(tt*1000)}|{int(tt*1000)},aresample=44100[a{k}]'); labels+=f'[a{k}]'
filt.append(f'{labels}amix=inputs={len(at)}:normalize=0,apad,atrim=0:{total}[aout]')
subprocess.check_call(['ffmpeg','-y','-loglevel','error',*inputs,'-filter_complex',';'.join(filt),'-map','0:v','-map','[aout]','-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-preset','slow','-c:a','aac','-b:a','128k','-movflags','+faststart','-r','30','/home/user/scratch/v5/out.mp4'])
print('done', total)
