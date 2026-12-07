#!/bin/bash
# Dựng khung dự án rap video. Chạy trong thư mục dự án mới (đã copy src/ và các script vào).
# Cách dùng: bash setup.sh <thư_mục_ảnh> <file_voice.mp3>
set -e
IMG_DIR=$1; VOICE=$2
npm init -y >/dev/null
npm i --silent remotion@4 @remotion/cli@4 @remotion/renderer@4 @remotion/bundler@4 react@18 react-dom@18 @fontsource/baloo-2 @fontsource/be-vietnam-pro @fontsource/bungee
mkdir -p public/fonts public/sfx public/img public/blur stills out
for f in baloo-2/files/baloo-2-{latin,latin-ext,vietnamese}-{700,800}-normal.woff2 be-vietnam-pro/files/be-vietnam-pro-{latin,latin-ext,vietnamese}-{700,800}-normal.woff2 bungee/files/bungee-{latin,latin-ext,vietnamese}-400-normal.woff2; do cp node_modules/@fontsource/$f public/fonts/; done
python3 - <<'PY'
import re,json
out=[]
for fam,css,w in [('Baloo 2','baloo-2/800.css',800),('Baloo 2','baloo-2/700.css',700),('Be Vietnam Pro','be-vietnam-pro/700.css',700),('Be Vietnam Pro','be-vietnam-pro/800.css',800),('Bungee','bungee/400.css',400)]:
    t=open('node_modules/@fontsource/'+css).read()
    for blk in re.findall(r'@font-face\s*{(.*?)}',t,re.S):
        src=re.search(r"url\(\./files/([^)]+\.woff2)\)",blk).group(1)
        if 'devanagari' in src: continue
        out.append(dict(family=fam,weight=w,file=src,range=re.search(r'unicode-range:\s*([^;]+);',blk).group(1).strip()))
open('src/fontlist.json','w').write(json.dumps(out,indent=1))
PY
# Ảnh: đánh số 1..N theo thứ tự lời rap; chuẩn 1920x1080 + nền mờ cho bản dọc
i=0; for f in $(ls "$IMG_DIR" | sort -V); do i=$((i+1)); ffmpeg -loglevel error -y -i "$IMG_DIR/$f" -vf "scale=1920:1080:flags=lanczos" -q:v 2 public/img/$i.jpg; ffmpeg -loglevel error -y -i public/img/$i.jpg -vf "scale=-2:1920,crop=1080:1920:0:0,boxblur=40:3,eq=saturation=1.2:brightness=0.04" -q:v 3 public/blur/$i.jpg; done
cp "$VOICE" public/rap.mp3
cd public/sfx
ffmpeg -loglevel error -y -f lavfi -i "anoisesrc=d=0.45:c=pink:a=0.9" -af "highpass=f=400,lowpass=f=6000,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.25:d=0.2,volume=0.9" -ac 2 -ar 48000 whoosh.wav
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.8*sin(2*PI*(900-700*t/0.09)*t)*exp(-t*35)':d=0.12:s=48000" -ac 2 pop.wav
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.9*sin(2*PI*(120-60*t)*t)*exp(-t*7)+0.3*(random(0)-0.5)*exp(-t*40)':d=0.6:s=48000" -ac 2 boom.wav
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.35*(sin(2*PI*1568*t)*gt(t,0)*exp(-(t)*14)+sin(2*PI*2093*t)*gt(t,0.07)*exp(-(t-0.07)*14)+sin(2*PI*2637*t)*gt(t,0.14)*exp(-(t-0.14)*14)+sin(2*PI*3136*t)*gt(t,0.21)*exp(-(t-0.21)*10))':d=0.7:s=48000" -ac 2 sparkle.wav
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.4*(sin(2*PI*1320*t)+0.5*sin(2*PI*2640*t)+0.25*sin(2*PI*3960*t))*exp(-t*3.5)':d=1.4:s=48000" -ac 2 ding.wav
echo "setup xong: sửa src/data.ts (SCENES, BUBBLE, BEATS) rồi chạy node stills.mjs Land 1.4 6.3 ..."
