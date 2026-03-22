require("dotenv").config();

const express  = require("express");
const app      = express();
const mongoose = require("mongoose");
const path     = require("path");
const methodOverride = require("method-override");
const session  = require("express-session");
const flash    = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");

const User    = require("./models/user.js");
const listingRoutes = require("./routes/listings.js");
const reviewRoutes  = require("./routes/reviews.js");
const userRoutes    = require("./routes/users.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust";

// ── Database ───────────────────────────────────────────────────────────────
main()
  .then(() => console.log("Connected to MongoDB successfully."))
  .catch((err) => { console.error("MongoDB error:", err); process.exit(1); });

async function main() {
  await mongoose.connect(MONGO_URL);
}

// ── View engine ────────────────────────────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ── Body parsing & static ──────────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// ── Session ────────────────────────────────────────────────────────────────
const sessionConfig = {
  secret: process.env.SESSION_SECRET || "wanderlust-dev-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7, // 1 week
    maxAge:   1000 * 60 * 60 * 24 * 7,
  },
};
app.use(session(sessionConfig));
app.use(flash());

// ── Passport ───────────────────────────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// ── Global locals ──────────────────────────────────────────────────────────
app.use((req, res, next) => {
  res.locals.success      = req.flash("success");
  res.locals.error        = req.flash("error");
  res.locals.currentUser  = req.user;          // available in all EJS views
  res.locals.mapboxToken  = process.env.MAPBOX_TOKEN;
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.get("/", (req, res) => res.redirect("/listings"));

app.use("/listings",                     listingRoutes);
app.use("/listings/:id/reviews",         reviewRoutes);
app.use("/",                             userRoutes);

// ── 404 ────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render("listings/404");
});

// ── Error handler ──────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  req.flash("error", err.message || "Something went wrong.");
  res.redirect("back");
});

// ── Start ──────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Wanderlust Phase 2 running at http://localhost:${PORT}`);
});
