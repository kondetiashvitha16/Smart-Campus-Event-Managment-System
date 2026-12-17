// Student.js: one document per student
const mongoose = require("mongoose");
const { DEPARTMENTS } = require("../config/constants");

const studentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, trim: true, match: [/^\d{3,10}$/, "studentId must be 3 to 10 digits"] },
  name: { type: String, required: true, trim: true, match: [/^[A-Za-z][A-Za-z .'-]+$/, "name must contain letters only"] },
  dept: { type: String, required: true, enum: { values: DEPARTMENTS, message: "dept must be one of " + DEPARTMENTS.join(", ") } },
  email: { type: String, required: true, trim: true, lowercase: true, match: [/^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}$/, "email is not valid"] },
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

studentSchema.index({ studentId: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });

module.exports = mongoose.model("Student", studentSchema);
