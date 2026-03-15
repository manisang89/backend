const express = require("express");
const FlightBooking = require("../model/flightBooking");
const fBookingService = require("../service/users");

const router = express.Router();

router.post("/bookFlight", async (req, res, next) => {
    try {
        const bookingObj = new FlightBooking(req.body);
        const bookingId = await fBookingService.bookFlight(bookingObj);
        res.status(201);
        res.json({ message: `Flight booking is successful with booking Id: ${bookingId}` });
    } catch (err) {
        next(err);
    }
});

router.get("/getAllBookings", async (req, res, next) => {
    try {
        const bookings = await fBookingService.getAllBookings();
        res.json(bookings);
    } catch (err) {
        next(err);
    }
});

router.get("/customerBookings/:customerId/:flightId", async (req, res, next) => {
    try {
        const bookings = await fBookingService.customerBookingsByFlight(
            req.params.customerId,
            req.params.flightId
        );
        res.json(bookings);
    } catch (err) {
        next(err);
    }
});

router.get("/bookingsByFlight/:flightId", async (req, res, next) => {
    try {
        const bookings = await fBookingService.getbookingsByFlightId(req.params.flightId);
        res.json(bookings);
    } catch (err) {
        next(err);
    }
});

router.put("/updateBooking/:bookingId", async (req, res, next) => {
    try {
        const bookingId = Number(req.params.bookingId);
        const updatedFlight = await fBookingService.updateBooking(bookingId, req.body.noOfTickets);
        res.json({ message: `Booking successfully updated!! updated flight details ${JSON.stringify(updatedFlight)}` });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
