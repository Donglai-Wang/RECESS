#!/bin/bash
# usage: tools/simbatch.sh MAP N  -> aggregated side wins over N parallel sims
MAP=$1; N=${2:-4}; cd "$(dirname "$0")/.."
for i in $(seq 1 $N); do (MAP=$MAP SECS=${SECS:-600} node tools/shot.js dist/RECESS.html tools/scen/sim.js review/shots_$i > /tmp/sim_$MAP_$i.txt 2>&1) & done; wait
cat /tmp/sim_$MAP_*.txt | grep -o '"sideWins":{"A":[0-9]*,"D":[0-9]*}' | node -e "let a=0,d=0;require('fs').readFileSync(0,'utf8').trim().split('\n').forEach(l=>{const m=/A\":(\d+),\"D\":(\d+)/.exec(l);if(m){a+=+m[1];d+=+m[2];}});console.log('$MAP attackers',a,'defenders',d,'A%',(a/(a+d)*100).toFixed(0))"
