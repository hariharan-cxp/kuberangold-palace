# Sample form data for local review

Synthetic values for every Palace form, for filling in by hand on the local dev server. All names, numbers, addresses
and tax IDs are made up. GSTIN and PAN values follow the correct format but aren't registered businesses. Emails use
`example.test`, a domain reserved for testing. Never use these values in production, and don't use real customer data
for testing.

Values were checked against the forms' rules on 3 December 2026. If a form refuses a value, the form's own message
says which rule changed.

## Catalog

### Category (Categories → Add category)

| Field | Value |
|---|---|
| Category name | Toe Rings |
| Slug | toe-rings |
| Display order | 12 (1 to 99; leave empty to sort by name after the numbered ones) |
| Photo | Optional. A photo you own, up to 10 MB |
| Visibility | Active |
| New badge | Ticked |

A second one: **Mangalsutra**, slug `mangalsutra`, display order 13.

Categories already in the database: Rings, Earrings, Jhumkas, Necklaces, Chokers, Pendants, Chains, Bangles, Bracelets,
Nose Pins, Anklets.

### Product (Products → Add product)

The price parts must add up exactly to the selling price, or leave all four parts empty. Weight takes up to 3 decimals.
Publishing needs a description, at least one photo and at least one size.

**Product 1: gold ring, two sizes**

| Field | Value |
|---|---|
| Product name | Aaradhya Leaf Gold Ring |
| Slug | aaradhya-leaf-gold-ring |
| Category | Rings |
| Metal | Gold |
| Description | A slim 22K gold band with a hand-finished leaf motif, polished for everyday wear. BIS hallmarked. |
| Status | Draft first; Published once photos are in |
| New badge | Ticked |
| Low stock alert at | 2 |
| Note for history | First listing for local review |

| Size | Purity | Weight (g) | Selling price (₹) | Metal value (₹) | Making charges (₹) | Stone charges (₹) | Tax (₹) | Stock |
|---|---|---|---|---|---|---|---|---|
| 12 | 22K (916) | 4.250 | 35226.00 | 29750.00 | 4450.00 | 0.00 | 1026.00 | 0 |
| 14 | 22K (916) | 4.600 | 38069.00 | 32200.00 | 4760.00 | 0.00 | 1109.00 | 0 |

Leave stock at 0 and add units with a stock receipt (below), so the stock history shows where they came from.

**Product 2: silver anklet**

| Field | Value |
|---|---|
| Product name | Meenakshi Silver Anklet Pair |
| Slug | meenakshi-silver-anklet-pair |
| Category | Anklets |
| Metal | Silver |
| Description | A pair of 92.5 sterling silver anklets with small bell drops. Sold as a pair. |
| Low stock alert at | 3 |

| Size | Purity | Weight (g) | Selling price (₹) | Metal value (₹) | Making charges (₹) | Stone charges (₹) | Tax (₹) |
|---|---|---|---|---|---|---|---|
| 10 inch | 92.5 Sterling | 18.500 | 2832.50 | 1850.00 | 900.00 | 0.00 | 82.50 |

**Product 3: gold earrings with stones**

| Field | Value |
|---|---|
| Product name | Kaveri Stone Drop Earrings |
| Slug | kaveri-stone-drop-earrings |
| Category | Earrings |
| Metal | Gold |
| Description | 18K gold drop earrings set with synthetic stones, with screw backs. |

| Size | Purity | Weight (g) | Selling price (₹) | Metal value (₹) | Making charges (₹) | Stone charges (₹) | Tax (₹) |
|---|---|---|---|---|---|---|---|
| Free size | 18K (750) | 3.100 | 25873.60 | 17670.00 | 2650.00 | 4800.00 | 753.60 |

Photos: upload photos you own (JPG, PNG or WebP, up to 10 MB each, at most 8 per product). Don't use photos from
other jewellers' websites.

### Collection (Collections → Add collection)

| Field | Value |
|---|---|
| Collection name | Festive Gold Edit |
| Slug | festive-gold-edit |
| Banner | A wide photo you own, up to 10 MB |
| Banner alt text | Gold rings and earrings on a cream cloth |
| Visibility | Active |
| Show on homepage | Ticked |
| Position | 4 (1 to 99) |
| Products | Aaradhya Leaf Gold Ring, Kaveri Stone Drop Earrings |

## Inventory

### Vendor (Vendors → Add vendor)

| Field | Value |
|---|---|
| Vendor name | Sri Murugan Jewel Craft (Demo) |
| Contact person | Senthil Kumar |
| Phone | 044 2345 6789 |
| Email | orders@murugan-craft.example.test |
| City | Chennai |
| GSTIN | 33AAAPL1234C1Z5 |
| Notes | Rings and bands; delivers twice a week |

### Stock receipt (Stock receipts → Receive stock)

| Field | Value |
|---|---|
| Vendor | Sri Murugan Jewel Craft (Demo), or any "(Demo)" vendor already listed |
| Vendor invoice or delivery note no. | SMJ/2026/0412 |
| Received on | Today, or up to 365 days back |
| Notes | First lot for the leaf ring |

| Product / size | Quantity | Unit cost (₹) |
|---|---|---|
| Aaradhya Leaf Gold Ring, size 12 | 3 | 31500.00 |
| Aaradhya Leaf Gold Ring, size 14 | 2 | 33900.00 |

Entering the same vendor invoice number twice shows a warning. That's expected.

### Stock adjustment (a SKU's page → Adjust)

| Field | Value |
|---|---|
| Direction | Remove (damaged, lost or returned to the vendor) |
| Units | 1 |
| Reason | Stock count correction: one piece damaged in display |

## People

### Staff member (Team → Add staff)

| Field | Value |
|---|---|
| Full name | Divya Raman |
| Work email | divya.raman@palace.example.test |
| Role | Store / fulfilment |
| Temporary password | Press **Generate**, then hand it to the person yourself. They must change it at first sign-in. |

Don't write staff passwords into this file or any other file in the repository.

### Role (Roles → Add role)

| Field | Value |
|---|---|
| Role name | Delivery coordinator |
| Description | Follows up shipments and delivery problems |
| Permissions | Under Orders: **View orders** and **Pack, dispatch and update deliveries** |
| Reason for this change | New role for the delivery desk |

Existing roles: Admin, Catalog manager, Inventory & vendors, Customer support, Accounts, Store / fulfilment, Store manager.

## Store

### Delivery PIN code (Shipping → Add PIN code)

| Field | Value |
|---|---|
| PIN code | 641001 |
| Area | Coimbatore – Town Hall |
| Delivery fee (₹) | 175 (0 for free delivery) |
| Status | Active |
| Reason for this change | Opening delivery to Coimbatore |

### Many PIN codes (Shipping → Add many)

| Field | Value |
|---|---|
| PIN codes | `641002-641010, 641018` (codes and ranges, up to 1,000 at once) |
| Area | Coimbatore |
| Delivery fee (₹) | 175 |
| Status | Active |
| Reason for this change | Opening delivery to Coimbatore |

Already active for testing: 600001 (Chennai, ₹150) and 625001 to 625005 (Madurai, ₹200).

### Settings (Settings → Edit)

Every save needs a **Reason for this change**, for example "Test values for local review".

**Manual payment (bank transfer)**

| Field | Value |
|---|---|
| Account name | Kuberangold Palace Demo Private Limited |
| Account number | 000111222333 |
| IFSC | TEST0001234 |
| UPI ID | palace.demo@testbank |
| Bank | Demo Bank |
| Branch | T. Nagar |

**Delivery**

| Field | Value |
|---|---|
| Free delivery on orders of (₹) | 25000 (leave blank to turn free delivery off) |

**Customer contact**

| Field | Value |
|---|---|
| Support phone | 044 2345 6789 |
| WhatsApp | 9000012345 |
| Support email | support@palace.example.test |
| Support hours | Mon–Sat, 10 am – 7 pm |

**Seller details for invoices**

| Field | Value |
|---|---|
| Legal name | Kuberangold Palace Demo Private Limited |
| Registered address | No. 12, Sample Towers, Demo Street, T. Nagar, Chennai 600017 |
| State | Tamil Nadu |
| GSTIN | 33ABCDE1234F1Z5 |
| PAN | ABCDE1234F |

The GSTIN must start with the state's GST code (33 for Tamil Nadu), and characters 3 to 12 must be the PAN. With a
Tamil Nadu seller, Chennai and Madurai orders show CGST + SGST; other states show IGST.

## Orders (staff)

| Step | Field | Value |
|---|---|---|
| Release for packing | Note for packing | Gift wrap requested |
| Pack | HUID (per item) | AB12C3 (6 letters or digits); tick hallmark checked, items match and packaging sealed |
| Dispatch | Carrier | Test Courier |
| | Tracking (AWB) number | TC1234567890 |
| | Tracking link | https://tracking.example.test/TC1234567890 (optional) |
| | Expected delivery | 3 days from today (up to 30 days) |
| | Staff note | Insured parcel, signature required |
| Delivery problem | Reason the customer sees | Nobody was available at the address |
| | Staff note | Courier will retry tomorrow |
| Cancel | Reason the customer sees | Customer asked by phone to cancel |
| Staff note on order | Note | Customer called, wants delivery after 6 pm |

### Payments and refunds (Accounts)

| Step | Field | Value |
|---|---|---|
| Approve a manual payment | Amount received (₹) | The order's exact total, for example 19733.00 |
| | Note | Matched on today's statement |
| Reject a manual payment | Reason the customer sees | No credit found for this UTR |
| Record a refund transfer | UTR of the transfer | 412345678901 |
| | Sent on | Today, or up to 30 days back |

### Returns

| Step | Field | Value |
|---|---|---|
| Reject a return | Reason the customer sees | The item shows wear that isn't covered by returns |
| Inspection | Each item | Back on sale, or Damaged / not resaleable |
| | Reason for writing off | Scratch on the band; not resaleable |

## Customer (storefront)

### Sign up

| Field | Value |
|---|---|
| Name | Priya Sundaram |
| Mobile number | 9000012345 (other test customers: 9000012346, 9000012347) |
| OTP | The code in the development toast |

### Account settings

| Field | Value |
|---|---|
| Name | Priya Sundaram |
| Email ID | priya.sundaram@example.test |

### Address (Saved Addresses → Add address)

| Field | Address 1 | Address 2 |
|---|---|---|
| Full name | Priya Sundaram | Priya Sundaram |
| Mobile number | 9000012345 | 9000012345 |
| House / flat, building | Flat 4B, Sample Towers | No. 8, Demo Complex |
| Street / area | 12 Demo Street, George Town | Sample Road, Tallakulam |
| Landmark | Near Test Park | (leave blank) |
| City / town | Chennai | Madurai |
| State | Tamil Nadu | Tamil Nadu |
| PIN code | 600001 (delivery ₹150) | 625002 (delivery ₹200) |
| Type | Home | Work |
| Default | Ticked | Not ticked |

### Payment (local test gateway)

The test gateway accepts only these published test card numbers and refuses any other. Palace keeps only the brand and
the last four digits.

| Card number | Brand | Result |
|---|---|---|
| 4111 1111 1111 1111 | Visa | Approved |
| 5555 5555 5555 4444 | Mastercard | Approved |
| 6521 1111 1111 1110 | RuPay | Approved |
| 4000 0000 0000 0002 | Visa | Declined |

| Field | Value |
|---|---|
| Name on card | Priya Sundaram |
| Expiry | Any future month and year, for example 12 / 2030 |
| CVV | Any 3 digits, for example 123 |
| UPI ID | priya@testbank (any name@bank format) |
| Net banking | Any bank in the list |

On the test gateway's page, choose **Approve payment** or **Decline**.

**Manual payment (bank transfer)**

| Field | Value |
|---|---|
| Transaction reference (UTR) | 412345678901 (6 to 34 characters) |
| Payment date | Today |
| Paid from (optional) | Demo Bank |

### Return request (a delivered order → Return)

| Field | Value |
|---|---|
| Items | Return 1 item |
| Reason | Wrong size |
| Additional details | Ordered size 12, need size 14 |

Returns can be requested up to 7 days after delivery.
