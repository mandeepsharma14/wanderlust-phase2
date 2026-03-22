const express = require("express");
const router = express.Router();
const multer = require("multer");
const { storage } = require("../cloudinary.js");
const upload = multer({ storage });

const Listing = require("../models/listing.js");
const { validateListing, isLoggedIn, isOwner } = require("../middleware.js");

// ── Geocode helper using Mapbox ────────────────────────────────────────────
const geocode = async (locationStr) => {
  try {
    const query = encodeURIComponent(locationStr);
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${process.env.MAPBOX_TOKEN}&limit=1`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.features && data.features.length > 0) {
      return data.features[0].geometry; // { type: "Point", coordinates: [lng, lat] }
    }
  } catch (e) {
    console.error("Geocoding error:", e.message);
  }
  return { type: "Point", coordinates: [0, 0] };
};

// ── Index ──────────────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;
    let filter = {};
    if (category && category !== "All") filter.category = category;
    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ title: regex }, { location: regex }, { country: regex }];
    }
    const allListings = await Listing.find(filter);
    res.render("listings/index", {
      allListings,
      activeCategory: category || "All",
      searchTerm: search || "",
      mapboxToken: process.env.MAPBOX_TOKEN,
    });
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not fetch listings.");
    res.redirect("/");
  }
});

// ── New ────────────────────────────────────────────────────────────────────
router.get("/new", isLoggedIn, (req, res) => {
  res.render("listings/new");
});

// ── Create ─────────────────────────────────────────────────────────────────
router.post("/", isLoggedIn, upload.single("listing[image]"), validateListing, async (req, res) => {
  try {
    const listingData = req.body.listing;

    // Handle uploaded image
    if (req.file) {
      listingData.image = { url: req.file.path, filename: req.file.filename };
    }

    // Geocode location for map pin
    const locationStr = `${listingData.location}, ${listingData.country}`;
    listingData.geometry = await geocode(locationStr);

    const listing = new Listing(listingData);
    listing.owner = req.user._id;
    await listing.save();

    req.flash("success", "New listing created successfully!");
    res.redirect(`/listings/${listing._id}`);
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not create listing.");
    res.redirect("/listings/new");
  }
});

// ── Show ───────────────────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate({ path: "reviews", populate: { path: "author", select: "username" } })
      .populate("owner", "username");

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }
    res.render("listings/show", { listing, mapboxToken: process.env.MAPBOX_TOKEN });
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not load that listing.");
    res.redirect("/listings");
  }
});

// ── Edit ───────────────────────────────────────────────────────────────────
router.get("/:id/edit", isLoggedIn, isOwner, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    res.render("listings/edit", { listing });
  } catch (err) {
    req.flash("error", "Could not load edit form.");
    res.redirect("/listings");
  }
});

// ── Update ─────────────────────────────────────────────────────────────────
router.put("/:id", isLoggedIn, isOwner, upload.single("listing[image]"), validateListing, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);

    // Update image if a new file was uploaded; otherwise preserve existing
    if (req.file) {
      // Delete old image from Cloudinary if it was user-uploaded
      if (listing.image.filename && listing.image.filename !== "listingimage") {
        const { cloudinary } = require("../cloudinary.js");
        await cloudinary.uploader.destroy(listing.image.filename);
      }
      req.body.listing.image = { url: req.file.path, filename: req.file.filename };
    } else {
      req.body.listing.image = listing.image;
    }

    // Re-geocode if location changed
    const locationStr = `${req.body.listing.location}, ${req.body.listing.country}`;
    req.body.listing.geometry = await geocode(locationStr);

    await Listing.findByIdAndUpdate(req.params.id, req.body.listing, { new: true, runValidators: true });
    req.flash("success", "Listing updated successfully!");
    res.redirect(`/listings/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not update listing.");
    res.redirect(`/listings/${req.params.id}/edit`);
  }
});

// ── Delete ─────────────────────────────────────────────────────────────────
router.delete("/:id", isLoggedIn, isOwner, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    // Delete image from Cloudinary if it was user-uploaded
    if (listing && listing.image.filename && listing.image.filename !== "listingimage") {
      const { cloudinary } = require("../cloudinary.js");
      await cloudinary.uploader.destroy(listing.image.filename);
    }
    await Listing.findByIdAndDelete(req.params.id);
    req.flash("success", "Listing deleted.");
    res.redirect("/listings");
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not delete listing.");
    res.redirect("/listings");
  }
});

module.exports = router;
