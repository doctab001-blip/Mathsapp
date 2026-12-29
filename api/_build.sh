#!/bin/sh
# Vercel runs this to build mathsride.com (see vercel.json).
grep -q "supabaseUrl: 'https://" config.js || { echo 'Accounts are off in config.js, so this must not go live.'; exit 1; }
sh api/_voice/get.sh
# Only the folder "site" is served. The voice model is 170 MB, and anyone downloading it would use up the free plan's traffic.
mkdir site || exit 1
for file in *; do
  case $file in
    site|api|types|node_modules|vercel.json|requirements.txt) ;;
    *) mv "$file" site/ || exit 1 ;;
  esac
done
