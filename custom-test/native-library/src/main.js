import { add, math_read as read, missing, multiply, store } from "lib:math";
import { print } from "jayess:console";
import { includes } from "jayess:string";

function main() {
  const sum = add(19, 23);
  if (sum !== 42 || multiply(1.5, 2) !== 3 || store(sum) !== null || read() !== 42) { return 1; }
  try {
    store(256);
    return 2;
  } catch (error) {
    if (!includes(error, "out of range")) { return 3; }
  }
  try {
    missing();
    return 4;
  } catch (error) {
    if (!includes(error, "Cannot find native symbol")) { return 5; }
  }
  print(sum);
  return 0;
}
