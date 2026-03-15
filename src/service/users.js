const validate = require("../utilities/validator.js");
const model = require("../model/users.js");

let fBookingService = {};

fBookingService.bookFlight = async (flightBooking) => {
    validate.validateFlightId(flightBooking.flightId);

    const customerObj = await model.checkCustomer(flightBooking.customerId);
    if (!customerObj) {
        const err = new Error("Customer not registered. Register to proceed");
        err.status = 404;
        throw err;
    }

    const flightObj = await model.checkAvailability(flightBooking.flightId);
    if (!flightObj) {
        const err = new Error("Flight Unavailable");
        err.status = 404;
        throw err;
    }

    if (flightObj.status === "Cancelled") {
        const err = new Error(`Sorry for the Inconvinience... ${flightBooking.flightId} is cancelled!!`);
        err.status = 400;
        throw err;
    }

    if (flightObj.availableSeats === 0) {
        const err = new Error(`Flight ${flightObj.flightId} is already full!!`);
        err.status = 406;
        throw err;
    }

    if (flightObj.availableSeats < flightBooking.noOfTickets) {
        const err = new Error(`Flight almost Full... Only ${flightObj.availableSeats} left!!`);
        err.status = 406;
        throw err;
    }

    flightBooking.bookingCost = flightBooking.noOfTickets * flightObj.fare;
    if (customerObj.walletAmount < flightBooking.bookingCost) {
        const amountNeeded = flightBooking.bookingCost - customerObj.walletAmount;
        const err = new Error(`Insufficient Wallet Amount. Add more Rs. ${amountNeeded} to continue booking`);
        err.status = 406;
        throw err;
    }

    return model.bookFlight(flightBooking);
};

fBookingService.getAllBookings = async () => {
    const bookings = await model.getAllBookings();
    if (!bookings) {
        const err = new Error("No Bookings is found in any flight");
        err.status = 404;
        throw err;
    }
    return bookings;
};

fBookingService.customerBookingsByFlight = async (customerId, flightId) => {
    const customerObj = await model.checkCustomer(customerId);
    if (!customerObj) {
        const err = new Error("Customer not found");
        err.status = 404;
        throw err;
    }

    const flightObj = await model.checkAvailability(flightId);
    if (!flightObj) {
        const err = new Error("Flight detail not found");
        err.status = 404;
        throw err;
    }

    const bookings = await model.customerBookingsByFlight(customerId, flightId);
    if (!bookings) {
        const err = new Error(`No Bookings found for ${customerId} in ${flightId}`);
        err.status = 404;
        throw err;
    }

    return bookings;
};

fBookingService.getbookingsByFlightId = async (flightId) => {
    validate.validateFlightId(flightId);

    const bookings = await model.getbookingsByFlightId(flightId);
    if (!bookings) {
        const err = new Error(`No Bookings found in ${flightId}`);
        err.status = 404;
        throw err;
    }

    return bookings;
};

fBookingService.updateBooking = async (bookingId, noOfTickets) => {
    validate.validateBookingId(bookingId);

    const flightObj = await model.checkBooking(bookingId);
    if (!flightObj) {
        const err = new Error(`No Bookings with bookingId ${bookingId}`);
        err.status = 404;
        throw err;
    }

    if (flightObj.status === "Cancelled") {
        const err = new Error(`Sorry for the Inconvenience... ${flightObj.flightId} has been cancelled!!`);
        err.status = 406;
        throw err;
    }

    if (flightObj.availableSeats === 0) {
        const err = new Error("Flight is already Full. Can't Book more tickets");
        err.status = 406;
        throw err;
    }

    if (flightObj.availableSeats < noOfTickets) {
        const err = new Error(`Flight almost Full. Only ${flightObj.availableSeats} seat left`);
        err.status = 406;
        throw err;
    }

    const bookingObj = (flightObj.bookings || []).find((booking) => booking.bookingId === bookingId);
    if (!bookingObj) {
        const err = new Error(`No Bookings with bookingId ${bookingId}`);
        err.status = 404;
        throw err;
    }

    const customerObj = await model.checkCustomer(bookingObj.customerId);
    if (!customerObj) {
        const err = new Error("Customer not found");
        err.status = 404;
        throw err;
    }

    const amountNeeded = (flightObj.fare * noOfTickets) - customerObj.walletAmount;
    if (amountNeeded > 0) {
        const err = new Error(`Insufficient Wallet Amount. Add more Rs. ${amountNeeded} to continue booking`);
        err.status = 406;
        throw err;
    }

    const updatedFlight = await model.updateBooking(bookingId, noOfTickets);
    if (!updatedFlight) {
        const err = new Error("update failed");
        err.status = 502;
        throw err;
    }

    return updatedFlight;
};

module.exports = fBookingService;
