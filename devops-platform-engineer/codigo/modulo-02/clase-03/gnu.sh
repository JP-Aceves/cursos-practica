#!/usr/bin/env bash
# Las mismas órdenes que fallan o cambian en macOS (BSD), ejecutadas con GNU (Ubuntu 26.04).
cd /tmp || exit 1
printf 'hola\n' > f.txt
echo '--- sed -i'; sed -i 's/hola/adios/' f.txt; echo "código: $?"; cat f.txt
echo '--- date -d'; date -d '10 days ago' +%F | sed 's/.*/<fecha>/'; echo "código: $?"
echo '--- date +%s%N'; date +%s%N | sed 's/[0-9]/N/g'
echo '--- grep -P'; echo abc123 | grep -oP '\d+'
echo '--- sed BRE \+'; echo aaa | sed 's/a\+/x/'
echo '--- stat'; stat -c %s f.txt
echo '--- versiones'; sed --version | head -1; grep --version | head -1; date --version | head -1
