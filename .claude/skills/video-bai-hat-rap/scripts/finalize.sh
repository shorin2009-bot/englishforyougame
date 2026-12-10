#!/usr/bin/env bash
# Ghép hình + tiếng, nén bản TIÊU CHUẨN (~25 MB cho 1 phút, H.264 + AAC) và gắn thumbnail làm ảnh bìa file.
# Cách dùng: bash finalize.sh <video_câm.mp4> <mix.wav> <thumbnail.jpg> <ra.mp4> [bitrate_video=2950k]
set -e; V=$1; A=$2; T=$3; O=$4; BR=${5:-2950k}; W=$(mktemp -d)
ffmpeg -loglevel error -y -i "$V" -c:v libx264 -preset slow -b:v $BR -pass 1 -passlogfile $W/p -an -f null /dev/null
ffmpeg -loglevel error -y -i "$V" -i "$A" -c:v libx264 -preset slow -b:v $BR -pass 2 -passlogfile $W/p -pix_fmt yuv420p \
  -c:a aac -b:a 192k -shortest $W/av.mp4 2>&1 | grep -v "2pass stats" || true
ffmpeg -loglevel error -y -i $W/av.mp4 -i "$T" -map 0 -map 1 -c copy -disposition:v:1 attached_pic -movflags +faststart "$O"
rm -rf $W; ffprobe -v error -show_entries stream=codec_name,width,height:format=duration,size -of compact "$O"
