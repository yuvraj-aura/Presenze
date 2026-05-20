const mongoose = require('mongoose');

const AttendanceLedgerSchema = new mongoose.Schema({
    courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    slot: {
        type: String,
        required: true,
        trim: true
    },
    records: [{
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student',
            required: true
        },
        status: {
            type: String,
            enum: ['Present', 'Absent', 'Late'],
            required: true
        }
    }]
});

// Compound unique index to prevent duplicate attendance logs
AttendanceLedgerSchema.index({ courseId: 1, date: 1, slot: 1 }, { unique: true });

const AttendanceLedger = mongoose.model('AttendanceLedger', AttendanceLedgerSchema);
module.exports = AttendanceLedger;
