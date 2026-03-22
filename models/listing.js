const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const listingSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: "",
  },
  image: {
    filename: { type: String, default: "listingimage" },
    url: {
      type: String,
      default: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=60",
      set: (v) =>
        v === "" || v === undefined
          ? "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=60"
          : v,
    },
  },
  price: { type: Number, min: 0 },
  location: { type: String, default: "" },
  country:  { type: String, default: "" },
  category: {
    type: String,
    enum: ["Beach", "Mountains", "Cities", "Islands", "Ski", "Cabins", "Other"],
    default: "Other",
  },
  // GeoJSON point — populated by Mapbox geocoding on create/update
  geometry: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0],
    },
  },
  // Owner — reference to User who created this listing
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  reviews: [
    {
      rating:    { type: Number, min: 1, max: 5 },
      comment:   { type: String },
      author:    { type: Schema.Types.ObjectId, ref: "User" },
      createdAt: { type: Date, default: Date.now },
    },
  ],
});

module.exports = mongoose.model("Listing", listingSchema);
