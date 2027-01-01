#!/usr/bin/env bash
# Construit static/swf/character-preview.swf, le film qui affiche un personnage dans la boutique (EMU129-449).
# Son code est dans scripts/frame_1/DoAction.as. Demande Node, Java et FFDec (tools/download-ffdec.sh d'Emu129-client) :
#
#   FFDEC_JAR=<ffdec-cli.jar> tools/character-preview/build.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
# Film vide : SWF 8, 220 x 260, 60 images/s comme les dessins du jeu, une image et un script à remplir.
node -e '
  const bits = [15, 0, 220 * 20, 0, 260 * 20].map((n, i) => n.toString(2).padStart(i ? 15 : 5, "0")).join("");
  const rect = Buffer.from(bits.padEnd(Math.ceil(bits.length / 8) * 8, "0").match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const body = Buffer.concat([rect, Buffer.from([0, 60, 1, 0, /* DoAction */ 0x01, 0x03, 0, /* ShowFrame */ 0x40, 0, /* End */ 0, 0])]);
  const head = Buffer.from([0x46, 0x57, 0x53, 8, 0, 0, 0, 0]);
  head.writeUInt32LE(head.length + body.length, 4);
  require("fs").writeFileSync(process.argv[1], Buffer.concat([head, body]));
' "$work/empty.swf"
mkdir -p static/swf
java -jar "$FFDEC_JAR" -importScript "$work/empty.swf" static/swf/character-preview.swf tools/character-preview/scripts
