const express = require("express");
const router = express.Router();
const passport = require("passport");
const User = require("../models/user.js");

// ── Signup form ────────────────────────────────────────────────────────────
router.get("/signup", (req, res) => {
  res.render("users/signup");
});

// ── Signup submit ──────────────────────────────────────────────────────────
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const user = new User({ username, email });
    const registered = await User.register(user, password);
    req.login(registered, (err) => {
      if (err) return next(err);
      req.flash("success", `Welcome to Wanderlust, ${username}!`);
      res.redirect("/listings");
    });
  } catch (err) {
    req.flash("error", err.message);
    res.redirect("/signup");
  }
});

// ── Login form ─────────────────────────────────────────────────────────────
router.get("/login", (req, res) => {
  res.render("users/login");
});

// ── Login submit ───────────────────────────────────────────────────────────
router.post("/login",
  passport.authenticate("local", {
    failureFlash: true,
    failureRedirect: "/login",
  }),
  (req, res) => {
    req.flash("success", `Welcome back, ${req.user.username}!`);
    const redirectUrl = req.session.returnTo || "/listings";
    delete req.session.returnTo;
    res.redirect(redirectUrl);
  }
);

// ── Logout ─────────────────────────────────────────────────────────────────
router.post("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.flash("success", "You have been logged out.");
    res.redirect("/listings");
  });
});

module.exports = router;
