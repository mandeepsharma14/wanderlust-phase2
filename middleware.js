const Joi = require("joi");
const Listing = require("./models/listing.js");

// ── Joi validation schema ──────────────────────────────────────────────────
const listingJoiSchema = Joi.object({
  listing: Joi.object({
    title:       Joi.string().required().messages({ "string.empty": "Title is required.", "any.required": "Title is required." }),
    description: Joi.string().allow("", null),
    price:       Joi.number().min(0).required().messages({ "number.base": "Price must be a number.", "any.required": "Price is required." }),
    location:    Joi.string().allow("", null),
    country:     Joi.string().allow("", null),
    category:    Joi.string().valid("Beach","Mountains","Cities","Islands","Ski","Cabins","Other").default("Other"),
    image:       Joi.object({ url: Joi.string().allow("","null",null), filename: Joi.string().allow("","null",null) }),
  }).required(),
});

// ── Validate listing body ──────────────────────────────────────────────────
const validateListing = (req, res, next) => {
  const { error } = listingJoiSchema.validate(req.body, { abortEarly: false });
  if (error) {
    const msg = error.details.map((d) => d.message).join(", ");
    req.flash("error", msg);
    return res.redirect("back");
  }
  next();
};

// ── isLoggedIn: protect routes that require authentication ─────────────────
const isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated()) return next();
  req.flash("error", "You must be logged in to do that.");
  req.session.returnTo = req.originalUrl;
  res.redirect("/login");
};

// ── isOwner: ensure current user owns the listing ─────────────────────────
const isOwner = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }
    if (!listing.owner || !listing.owner.equals(req.user._id)) {
      req.flash("error", "You do not have permission to do that.");
      return res.redirect(`/listings/${req.params.id}`);
    }
    next();
  } catch (err) {
    req.flash("error", "Something went wrong.");
    res.redirect("/listings");
  }
};

// ── isReviewAuthor: ensure user owns the specific review ──────────────────
const isReviewAuthor = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }
    const review = listing.reviews.id(req.params.reviewId);
    if (!review || !review.author || !review.author.equals(req.user._id)) {
      req.flash("error", "You do not have permission to delete that review.");
      return res.redirect(`/listings/${req.params.id}`);
    }
    next();
  } catch (err) {
    req.flash("error", "Something went wrong.");
    res.redirect("/listings");
  }
};

module.exports = { validateListing, isLoggedIn, isOwner, isReviewAuthor };
