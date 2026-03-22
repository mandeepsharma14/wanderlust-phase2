const express = require("express");
const router = express.Router({ mergeParams: true });

const Listing = require("../models/listing.js");
const { isLoggedIn, isReviewAuthor } = require("../middleware.js");

// ── Add review ─────────────────────────────────────────────────────────────
router.post("/", isLoggedIn, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }
    const { rating, comment } = req.body.review;
    if (!rating || rating < 1 || rating > 5) {
      req.flash("error", "Please select a rating between 1 and 5.");
      return res.redirect(`/listings/${req.params.id}`);
    }
    listing.reviews.push({ rating: Number(rating), comment, author: req.user._id });
    await listing.save();
    req.flash("success", "Review added!");
    res.redirect(`/listings/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not add review.");
    res.redirect(`/listings/${req.params.id}`);
  }
});

// ── Delete review ──────────────────────────────────────────────────────────
router.delete("/:reviewId", isLoggedIn, isReviewAuthor, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    listing.reviews = listing.reviews.filter(
      (r) => r._id.toString() !== req.params.reviewId
    );
    await listing.save();
    req.flash("success", "Review deleted.");
    res.redirect(`/listings/${req.params.id}`);
  } catch (err) {
    console.error(err);
    req.flash("error", "Could not delete review.");
    res.redirect(`/listings/${req.params.id}`);
  }
});

module.exports = router;
