#!/bin/sh
# Geeft elk bestand een nieuw versienummer, zodat browsers na een wijziging
# meteen alle nieuwe bestanden laden en niet een oude versie uit hun cache.
cd "$(dirname "$0")"
v=$(date +%Y%m%d%H%M)
sed -i -E "s#(href=\"style\.css|src=\"app\.js)(\?v=[0-9]+)?\"#\1?v=$v\"#" index.html
sed -i -E "s#from '\./(animals|store|config|feest)\.js(\?v=[0-9]+)?'#from './\1.js?v=$v'#" app.js store.js
echo "versie $v"
