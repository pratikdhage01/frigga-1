import mongoose from 'mongoose';
import { CATEGORIES, LIMITS } from '../../../shared/expenseRules.js';

/**
 * Request bodies are validated by shared/expenseRules.js before they reach
 * the model. The schema constraints below are a second line of defence that
 * keeps the collection consistent even if data is written another way.
 */
const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: LIMITS.titleMax },
    amount: { type: Number, required: true, min: 0.01, max: LIMITS.amountMax },
    category: { type: String, required: true, enum: CATEGORIES },
    // Stored as UTC midnight of the calendar day the user picked.
    date: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: LIMITS.noteMax, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        // Expose the calendar day only, so clients never shift it by timezone.
        ret.date = ret.date.toISOString().slice(0, 10);
        return ret;
      },
    },
  },
);

expenseSchema.index({ date: -1, createdAt: -1 });
expenseSchema.index({ category: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
