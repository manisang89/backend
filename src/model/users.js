const dbModel = require('../utilities/connection');

const flightBookingDb = {};

// Do not modify or remove this method
flightBookingDb.generateId = async () => {
    const model = await dbModel.getFlightCollection();
    const ids = await model.distinct("bookings.bookingId");
    const maxId = ids.length ? Math.max(...ids) : 2000;
    return maxId + 1;
};

flightBookingDb.checkCustomer = async (customerId) => {
    const model = await dbModel.getCustomerCollection();
    const customerObj = await model.findOne({ customerId: customerId });
    return customerObj || null;
};

flightBookingDb.checkBooking = async (bookingId) => {
    const model = await dbModel.getFlightCollection();
    const bookingObj = await model.findOne({ "bookings.bookingId": bookingId });
    return bookingObj || null;
};

flightBookingDb.checkAvailability = async (flightId) => {
    const model = await dbModel.getFlightCollection();
    const flightObj = await model.findOne({ flightId: flightId });
    return flightObj || null;
};

flightBookingDb.updateCustomerWallet = async (customerId, bookingCost) => {
    const model = await dbModel.getCustomerCollection();
    const updateResult = await model.updateOne(
        { customerId: customerId },
        { $inc: { walletAmount: -bookingCost } }
    );
    const modified = updateResult.modifiedCount || updateResult.nModified || 0;
    return modified > 0;
};

flightBookingDb.bookFlight = async (flightBooking) => {
    const model = await dbModel.getFlightCollection();
    const bookingId = await flightBookingDb.generateId();

    const bookingObj = {
        customerId: flightBooking.customerId,
        bookingId: bookingId,
        noOfTickets: flightBooking.noOfTickets,
        bookingCost: flightBooking.bookingCost
    };

    const bookingUpdate = await model.updateOne(
        { flightId: flightBooking.flightId },
        { $push: { bookings: bookingObj } }
    );

    const bookingModified = bookingUpdate.modifiedCount || bookingUpdate.nModified || 0;
    if (bookingModified <= 0) {
        const err = new Error("Booking failed");
        err.status = 500;
        throw err;
    }

    const seatUpdate = await model.updateOne(
        { flightId: flightBooking.flightId },
        { $inc: { availableSeats: -flightBooking.noOfTickets } }
    );

    const seatModified = seatUpdate.modifiedCount || seatUpdate.nModified || 0;
    if (seatModified <= 0) {
        const err = new Error("Seats not updated");
        err.status = 502;
        throw err;
    }

    const walletUpdated = await flightBookingDb.updateCustomerWallet(
        flightBooking.customerId,
        flightBooking.bookingCost
    );

    if (!walletUpdated) {
        const err = new Error("Wallet not updated");
        err.status = 502;
        throw err;
    }

    return bookingId;
};

flightBookingDb.getAllBookings = async () => {
    const model = await dbModel.getFlightCollection();
    const flights = await model.find({}, { bookings: 1, _id: 0 }).lean();
    const allBookings = flights.flatMap((flight) => flight.bookings || []);
    return allBookings.length ? allBookings : null;
};

flightBookingDb.customerBookingsByFlight = async (customerId, flightId) => {
    const model = await dbModel.getFlightCollection();
    const flight = await model.findOne({ flightId: flightId }, { bookings: 1, _id: 0 }).lean();

    if (!flight || !flight.bookings || !flight.bookings.length) {
        return null;
    }

    const customerBookings = flight.bookings.filter((booking) => booking.customerId === customerId);
    return customerBookings.length ? customerBookings : null;
};

flightBookingDb.getbookingsByFlightId = async (flightId) => {
    const model = await dbModel.getFlightCollection();
    const flight = await model.findOne({ flightId: flightId }, { bookings: 1, _id: 0 }).lean();

    if (!flight || !flight.bookings || !flight.bookings.length) {
        return null;
    }

    return flight.bookings;
};

flightBookingDb.updateBooking = async (bookingId, noOfTickets) => {
    const model = await dbModel.getFlightCollection();
    const flight = await model.findOne({ "bookings.bookingId": bookingId }).lean();

    if (!flight) {
        return null;
    }

    const booking = (flight.bookings || []).find((bookingObj) => bookingObj.bookingId === bookingId);
    if (!booking) {
        return null;
    }

    const extraCost = flight.fare * noOfTickets;

    const bookingUpdate = await model.updateOne(
        { "bookings.bookingId": bookingId },
        {
            $inc: {
                "bookings.$.noOfTickets": noOfTickets,
                "bookings.$.bookingCost": extraCost,
                availableSeats: -noOfTickets
            }
        }
    );

    const bookingModified = bookingUpdate.modifiedCount || bookingUpdate.nModified || 0;
    if (bookingModified <= 0) {
        return null;
    }

    const walletUpdated = await flightBookingDb.updateCustomerWallet(booking.customerId, extraCost);
    if (!walletUpdated) {
        return null;
    }

    return flightBookingDb.checkAvailability(flight.flightId);
};

module.exports = flightBookingDb;
