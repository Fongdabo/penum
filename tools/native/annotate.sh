#!/usr/bin/env bash
# Shows the end of a log file on the run's summary page as an annotation (the run logs need GitHub's Actions pages):
# annotate.sh <error|warning|notice> <title> <file> [bytes, default 3500]
lvl=$1; title=$2; f=$3; n=${4:-3500}
[ -f "$f" ] || exit 0
msg=$(tail -c "$n" "$f" | tr -d '\r' | sed -e 's/%/%25/g' | awk '{printf "%s%%0A", $0}')
echo "::$lvl title=$title::$msg"
