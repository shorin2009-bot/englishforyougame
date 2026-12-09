set -e
gen() {
  echo "(voice_cmu_us_slt_arctic_hts) (utt.save.wave (utt.synth (Utterance Text \"$2\")) \"raw_$1.wav\" \"riff\")" > t.scm
  festival -b t.scm >/dev/null 2>&1
  ffmpeg -v error -y -i raw_$1.wav -ar 44100 -ac 1 -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.2" -c:a libmp3lame -b:a 96k q$1.mp3
}
gen 1 "Can you name some gifted students in your school?"
gen 2 "When does the first-term test take place?"
gen 3 "Do you have to take an entrance examination to study at your school?"
gen 4 "What kind of facilities does your school have?"
gen 5 "What types of outdoor activities do you like to take part in?"
