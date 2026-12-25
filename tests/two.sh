# two.sh out '[views]' '[views]' names... : two browsers in parallel, then a contact sheet
o=$1; a=$2; b=$3; shift 3; cd /tmp/work/t; (node look.js "$a" | grep -v load) & (node look.js "$b" | grep -v load) & wait; l=""; for n in "$@"; do l="$l ../$n.jpg"; done; python3 grid.py $o $l; cd ..; python3 samp.py ${l//..\//} | tail -$#
