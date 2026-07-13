# Delivery Date Checkout Extension

## Overview

This Shopify Checkout UI Extension displays a delivery date picker for selected shipping methods. Customers can only choose valid delivery dates, while unavailable dates are automatically disabled.

## Metafields

### Shop Metafields

| Namespace | Key                | Purpose                                                             |
| --------- | ------------------ | ------------------------------------------------------------------- |
| `custom`  | `delivery_methods` | List of shipping method titles that require a delivery date picker. |
| `custom`  | `blocked_dates`    | List of blocked delivery dates (e.g. bank holidays).                |

### Cart Metafield

| Namespace | Key             | Type   |
| --------- | --------------- | ------ |
| `custom`  | `delivery_date` | `date` |

Stores the customer's selected delivery date during checkout.

### Order Metafield

An Order metafield (`custom.delivery_date`) is available to store the selected delivery date after checkout.

## Functionality

* Displays the date picker only for configured shipping methods.
* Disables:

  * Sundays
  * Mondays
  * Tomorrow
  * Dates listed in `blocked_dates`
* Automatically selects the next available delivery date.
* Saves the selected date to the cart metafield.
* Removes the metafield when a non-configured shipping method is selected.
