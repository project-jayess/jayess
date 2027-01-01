import { sleep, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { appendTextSync } from "jayess:fs";

function main() {
  while (true) {
    print("Development probe");
    appendTextSync("heartbeat.txt", "Development probe\n");
    waitSync(sleep(400));
  }
}
