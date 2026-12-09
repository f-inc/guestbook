import test from "node:test";
import assert from "node:assert/strict";
import { guestStatusDefaultMessage } from "../../guest-status-messages";
test("the public app never invents organizational approval or rejection messages", () => {
 for (const status of ["going","declined","waitlisted"]) assert.equal(guestStatusDefaultMessage(status,[{title:"Community event"}]), "");
});
