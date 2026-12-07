set -e
cd out
for c in Land Port; do
  m=$(ffmpeg -hide_banner -i ${c}_raw.mp4 -af loudnorm=I=-14:TP=-2.2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  ii=$(echo "$m" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")
  read I TP LRA TH OFF <<< "$ii"
  AF="loudnorm=I=-14:TP=-2.2:LRA=11:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$TH:offset=$OFF:linear=true,aresample=48000"
  if [ $c = Land ]; then SMALL="scale=1280:720:flags=lanczos"; else SMALL="scale=720:1280:flags=lanczos"; fi
  ffmpeg -loglevel error -y -i ${c}_raw.mp4 -af "$AF" -c:v libx264 -preset slow -b:v 3300k -maxrate 4800k -bufsize 7000k -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ${c}_main.mp4
  ffmpeg -loglevel error -y -i ${c}_raw.mp4 -af "$AF" -vf "$SMALL" -c:v libx264 -preset slow -b:v 1350k -maxrate 2000k -bufsize 3000k -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart ${c}_light.mp4
done
ls -la
for f in Land_main.mp4 Port_main.mp4; do ffmpeg -hide_banner -i $f -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input (Integrated|True)"; done
