#!/usr/bin/env bash
# Bảng đối chiếu "câu hát <-> ảnh": chụp 1 khung giữa mỗi câu, ghép lưới 2 cột, có ghi số câu + giây.
# Cách dùng: bash contact_sheet.sh <video.mp4> <ra.jpg> <giây_1> <giây_2> ...
set -e; V=$1; O=$2; shift 2; W=$(mktemp -d); i=0; L=""
for t in "$@"; do i=$((i+1)); ffmpeg -loglevel error -y -ss $t -i "$V" -frames:v 1 -vf "scale=640:-1,pad=640:400:0:40:white,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='Cau $i  (giay $t)':x=12:y=8:fontsize=26:fontcolor=black" $W/c_$(printf %02d $i).jpg; done
[ $((i % 2)) -eq 1 ] && cp $W/c_$(printf %02d $i).jpg $W/c_99.jpg && ffmpeg -loglevel error -y -i $W/c_99.jpg -vf "drawbox=t=fill:c=white" $W/c_99.jpg
ffmpeg -loglevel error -y -pattern_type glob -i "$W/c_*.jpg" -vf "tile=2x$(( (i+1)/2 ))" -frames:v 1 "$O"; rm -rf $W; echo "ok $O"
