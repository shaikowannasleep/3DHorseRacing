#!/bin/sh
# dev/ls.sh <q> jobs...
cd /home/user/3dhorseracing/web; q=$1; shift
node tools/build.mjs dev/land.js dev/out/land.html --dev && timeout 280 node dev/landshots.mjs "dev/out/land.html?q=$q" /tmp/land "$@" 2>&1 | grep -v 'GPU stall\|404'
