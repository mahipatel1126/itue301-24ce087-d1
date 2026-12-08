const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const calculateCharge = (weightKg, serviceType) => {
  let amount = 50 + 20 * weightKg;
  if (serviceType === 'express') {
    amount *= 1.5;
  }
  return Math.round(amount);
};

const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

/**
 * POST /api/v1/parcels
 * Customer-only endpoint to book a new parcel.
 */
const bookParcel = async (req, res, next) => {
  try {
    const {
      originHubId,
      destinationHubId,
      destinationCity,
      weightKg,
      serviceType,
      senderName,
      senderPhone,
      receiverName,
      receiverPhone,
    } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required',
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub is currently not operational',
      });
    }

    let destinationHub = null;
    if (destinationHubId) {
      destinationHub = await Hub.findById(destinationHubId);
      if (!destinationHub) {
        return res.status(400).json({
          success: false,
          message: 'Destination hub does not exist',
        });
      }
    }

    const customer = await Customer.findById(req.user.id).select('name email phone').lean();

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationHubId: destinationHub ? destinationHub._id : undefined,
      destinationCity: destinationCity.trim(),
      senderName: senderName?.trim() || customer?.name || '',
      senderPhone: senderPhone?.trim() || customer?.phone || '',
      receiverName: receiverName?.trim() || '',
      receiverPhone: receiverPhone?.trim() || '',
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate([
      { path: 'originHubId', select: 'name city' },
      { path: 'destinationHubId', select: 'name city' },
    ]);

    // Emit event asynchronously; API returns 201 without awaiting notification
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : '',
    });

    return res.status(201).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/parcels
 * Agent-only endpoint returning all parcels with sender, receiver, and hub details.
 */
const getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email phone')
      .populate('originHubId', 'name city pincode')
      .populate('destinationHubId', 'name city pincode');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/parcels/my
 * Customer-only endpoint returning the logged-in customer's parcels sorted newest first.
 */
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('destinationHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only endpoint to cancel a booked parcel.
 */
const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you can only cancel your own parcels',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked parcels can be cancelled. Current status is '${parcel.status}'.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate([
      { path: 'originHubId', select: 'name city' },
      { path: 'destinationHubId', select: 'name city' },
    ]);

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint to advance parcel status strictly one step forward in FLOW.
 */
const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const nextIndex = FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${nextStatus}'. Must move one step forward along ${FLOW.join(' -> ')}.`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();
    await parcel.populate([
      { path: 'customerId', select: 'name email phone' },
      { path: 'originHubId', select: 'name city pincode' },
      { path: 'destinationHubId', select: 'name city pincode' },
    ]);

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { bookParcel, getAllParcels, getMyParcels, cancelParcel, updateParcelStatus };
