set -e
for c in Land Port; do
  npx remotion render src/index.ts $c out/${c}_raw.mp4 --codec=h264 --crf=17 --jpeg-quality=92 --concurrency=4 --browser-executable=/usr/bin/google-chrome --log=error
done
echo RENDER_DONE
