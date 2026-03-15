let Validator = {};

Validator.validateFlightId = function (flightId) {
   // validate the flightId 
    let pattern = /^IND-[1-9][0-9]{2}$/;
    if (!pattern.test(flightId)) {
        const err = new Error("Error in flight Id");
        err.status = 406;
        throw err;
    }
}


Validator.validateBookingId = function (bookingId) {
    // validate the bookingId
    let pattern = /^[0-9]{4}$/;
    if (!pattern.test(String(bookingId))) {
        const err = new Error("Error booking Id")
        err.status = 406;
        throw err;
    }
}

module.exports = Validator;