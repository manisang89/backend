const express = require("express");
const bodyParser = require("body-parser");

const create = require("./model/dbsetup");
const tester = require("../parserModule/parser").reportGenerator;
const requestLogger = require("./utilities/requestlogger");
const router = require("./routes/routing");
const errorLogger = require("./utilities/errorlogger");

const app = express();

app.use(bodyParser.json());
app.use(requestLogger);
app.use(router);

app.get("/setupDb", async (req, res) => {
    try {
        const data = await create.setupDb();
        res.send(data);
    } catch (err) {
        res.send("Error occurred during insertion of data");
    }
});

app.get("/test", async (req, res) => {
    try {
        const data = await tester();
        console.log("--- Verification Completed ---");
        res.send(data);
    } catch (err) {
        console.log(err.message);
    }
});

app.use(errorLogger);

if (!module.parent) {
    app.listen(1050);
}
console.log("Server listening in port 1050");

module.exports = app;
