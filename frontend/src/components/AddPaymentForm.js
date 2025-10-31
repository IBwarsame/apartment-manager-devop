import React, { useState, useEffect } from "react";

function AddPaymentForm({ onClose, onPaymentAdded }) {
  const [formData, setFormData] = useState({
    apartment: "",
    booking: "", // This will now hold a tenant ID or null
    amount: "",
    dueDate: "",
    status: "pending",
    paymentMethod: "",
    notes: "",
  });

  const [apartments, setApartments] = useState([]);
  // Renamed 'bookings' to 'tenants' and 'filteredBookings' to 'filteredTenants'
  const [tenants, setTenants] = useState([]);
  const [filteredTenants, setFilteredTenants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Fetch apartments and TENANTS (not bookings)
    Promise.all([
      fetch("http://localhost:8000/api/apartments").then(res => res.json()),
      fetch("http://localhost:8000/api/tenants").then(res => res.json()) // Fetch tenants here
    ])
    .then(([apartmentsData, tenantsData]) => { // Renamed 'bookingsData' to 'tenantsData'
      setApartments(apartmentsData);
      setTenants(tenantsData); // Set tenants state
    })
    .catch(err => console.error("Error fetching data for payment form:", err));
  }, []);

  // Filter TENANTS when apartment changes
  useEffect(() => {
    if (formData.apartment) {
      // Filter for active tenants whose 'apartment' field matches selected apartment's _id
      const relevantTenants = tenants.filter(
        tenant => tenant.apartment && tenant.apartment._id === formData.apartment && tenant.status === "active"
      );
      setFilteredTenants(relevantTenants); // Set filtered tenants
    } else {
      setFilteredTenants([]);
    }
    // Reset selected booking/tenant if apartment changes
    setFormData(prev => ({ ...prev, booking: "" }));
  }, [formData.apartment, tenants]); // Depend on formData.apartment and tenants state

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const paymentData = {
        ...formData,
        amount: parseFloat(formData.amount),
        // --- THIS LINE IS THE CRITICAL FIX FOR THE BOOKING ID ---
        booking: formData.booking === "" ? null : formData.booking, // Send null if no tenant is selected
        // --- END FIX ---
      };

      const response = await fetch("http://localhost:8000/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(paymentData),
      });

      const data = await response.json();

      if (response.ok) {
        onPaymentAdded(data);
        onClose();
      } else {
        setError(data.error || "Failed to add payment");
      }
    } catch (error) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const occupiedApartments = apartments.filter(apt => apt.status === "occupied");

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Record Payment</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="payment-form">
          {error && <div className="error-message">{error}</div>}

          {/* Apartment + Amount Row */}
          <div className="form-row">
            <div className="form-group">
              <label>Apartment *</label>
              <select
                name="apartment"
                value={formData.apartment}
                onChange={handleChange}
                required
              >
                <option value="">Select Apartment</option>
                {occupiedApartments.map((apt) => (
                  <option key={apt._id} value={apt._id}>
                    Unit {apt.number} - Floor {apt.floor}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Amount ($) *</label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                placeholder="1200.00"
              />
            </div>
          </div>

          {/* Tenant Selection (if apartment selected) */}
          {formData.apartment && (
            <div className="form-group">
              <label>Tenant (Optional)</label> {/* Label changed from Tenant/Booking */}
              <select
                name="booking" // Still map to 'booking' in formData
                value={formData.booking}
                onChange={handleChange}
              >
                <option value="">Select Tenant (Optional)</option>
                {/* Iterate through filteredTenants */}
                {filteredTenants.length > 0 ? (
                  filteredTenants.map((tenant) => (
                    <option key={tenant._id} value={tenant._id}>
                      {tenant.name} - Unit {tenant.apartment?.number}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>No active tenants for this apartment</option>
                )}
              </select>
              <small>Optional - links payment to a specific active tenant</small>
            </div>
          )}

          {/* Due Date + Status Row */}
          <div className="form-row">
            <div className="form-group">
              <label>Due Date *</label>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Status *</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
          </div>

          {/* Payment Method */}
          <div className="form-group">
            <label>Payment Method</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
            >
              <option value="">Select Method (Optional)</option>
              <option value="cash">Cash</option>
              <option value="check">Check</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="credit_card">Credit Card</option>
              {/* Removed Venmo and Zelle */}
            </select>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label>Notes</label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows="3"
              placeholder="Additional payment details..."
            />
          </div>

          <div className="form-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? "Recording..." : "Record Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddPaymentForm;