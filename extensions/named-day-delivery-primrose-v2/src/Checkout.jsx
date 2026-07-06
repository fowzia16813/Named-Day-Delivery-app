import { useAppMetafields } from "@shopify/ui-extensions/checkout/preact";
import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useCallback, useEffect, useState } from "preact/hooks";

export default function () {
  render(<Extension />, document.body);
}
console.log("Named Day Delivery Extension V2 Loaded");
function Extension() {
  // Set a function to handle updating a metafield
  const { applyMetafieldChange } = shopify;
  const metafields = useAppMetafields();
  //Find the delivery date metafield for the checkout
  const [delivery_method_names] = useAppMetafields({
    type: "shop",
    namespace: "custom",
    key: "delivery_methods",
  });

  // Find the shop metafield by namespace and key
  const [blocked_dates] = useAppMetafields({
    type: "shop",
    namespace: "custom",
    key: "blocked_dates",
  });

  // (Optional) Read the existing cart metafield back, so the picker reflects
  // any previously saved value on the cart.
  const [delivery_date_cart] = useAppMetafields({
    type: "cart",
    namespace: "custom",
    key: "delivery_date",
  });

  const [list_dates, setListDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");

  const metafieldNamespace = "custom";
  const metafieldKey = "delivery_date";
  const metafieldType = "date"; // metafield definition type

  function getNextAvailableDate(blockedDates) {
    // Step 1: Start from day after tomorrow
    let selectedDate = new Date();
    selectedDate.setDate(selectedDate.getDate() + 2);

    // Helper function to format date as YYYY-MM-DD
    const formatDate = (d) => d.toISOString().split("T")[0];

    // Step 2: Loop until we find a date not in the blocked list
    while (
      blockedDates.includes(formatDate(selectedDate)) ||
      selectedDate.getDay() === 0 ||
      selectedDate.getDay() === 1
    ) {
      selectedDate.setDate(selectedDate.getDate() + 1); // move to next day
    }

    // Step 3: Return the available date
    return formatDate(selectedDate);
  }
const updateDeliveryDate = useCallback(async (newDate) => {
  if (delivery_date_cart?.metafield?.value === newDate) {
    return;
  }

  await applyMetafieldChange({
    type: "updateCartMetafield",
    metafield: {
      namespace: metafieldNamespace,
      key: metafieldKey,
      type: metafieldType,
      value: newDate,
    },
  });
}, [applyMetafieldChange, delivery_date_cart?.metafield?.value]);
 

  const handleChangeDate = useCallback(
    async (event) => {
      const newDate = event.target.value;
      // console.log("handleChangeDate called with:", newDate);
      if (selectedDate !== newDate) {
        setSelectedDate(newDate);
      }
      // console.log("Selected date:", newDate);
      // NEW API: updateCartMetafield
      const result = await applyMetafieldChange({
        type: "updateCartMetafield",
        metafield: {
          namespace: metafieldNamespace,
          key: metafieldKey,
          type: metafieldType, // "date" (or "single_line_text_field")
          value: newDate, // YYYY-MM-DD
        },
      });

      if (result?.type === "error") {
        console.error("Failed to set cart metafield:", result.message);
      }
    },
    [applyMetafieldChange]
  );

  const deliveryGroupList = shopify.target.value;
  // console.log("selected date after every change:", selectedDate);
  /* Guard against duplicate rendering of `shipping-option-list.render-after` target for one-time purchase and subscription sections.
   * Calling `applyMetafieldChange()` on the same namespace-key pair from duplicated extensions would otherwise cause an overwrite of the metafield value.
   * Instead of guarding, another approach would be to prefix the metafield key when calling `applyMetafieldChange()`.
   * The Delivery Group List's (shopify.target.value) `groupType` could be used to such effect.
   */
  if (!deliveryGroupList || deliveryGroupList.groupType !== "oneTimePurchase") {
    return null;
  }

  const { deliveryGroups } = deliveryGroupList;

  // Function to compute if "expected" is selected in any of the delivery groups
  const titleArray = delivery_method_names?.metafield?.value
    ? JSON.parse(delivery_method_names.metafield.value)
    : [];

  const isNamedDaySelected = () => {
    const expressHandles = new Set(
      deliveryGroups.flatMap(({ deliveryOptions }) =>
        deliveryOptions
          .filter(({ title }) => titleArray.includes(title))
          .map(({ handle }) => handle)
      )
    );
    return deliveryGroups.some(({ selectedDeliveryOption }) =>
      expressHandles.has(selectedDeliveryOption?.handle)
    );
  };


  useEffect(() => {
  if (!isNamedDaySelected()) return;
  if (!blocked_dates?.metafield?.value) return;

  try {
    const blocked = JSON.parse(blocked_dates.metafield.value);

    setListDates(blocked);

    // Prefer the value already stored on the cart, if any.
    const existing = delivery_date_cart?.metafield?.value;

    const next =
      existing && !blocked.includes(existing)
        ? existing
        : getNextAvailableDate(blocked);

    if (selectedDate !== next) {
      setSelectedDate(next);
    }

    // Only update Shopify if the metafield is actually different.
    if (delivery_date_cart?.metafield?.value !== next) {
      updateDeliveryDate(next);
    }

  } catch (error) {
    console.error("Error parsing blocked_dates metafield:", error);
  }
}, [blocked_dates, delivery_date_cart]);
  const clearMetafield = useCallback(() => {
    return applyMetafieldChange({
      type: "removeCartMetafield",
      namespace: "custom",
      key: "delivery_date",
    });
  }, [applyMetafieldChange]);

  
useEffect(() => {
  if (isNamedDaySelected()) return;

  if (selectedDate !== null) {
    setSelectedDate(null);
  }

  if (delivery_date_cart?.metafield?.value) {
    clearMetafield();
  }
}, [
  delivery_date_cart?.metafield?.value,
  deliveryGroups,
]);
  const tomorrowDate = formatDate(new Date(Date.now() + 86400000));
  const disallowedDates = [...list_dates, `--${tomorrowDate}`]
    .filter(Boolean)
    .join(",");

  return isNamedDaySelected() && list_dates.length > 0 ? (
    <>
      <s-heading>Select a date for delivery</s-heading>
      <s-date-picker
        value={selectedDate}
        onChange={handleChangeDate}
        disallow={disallowedDates}
        disallowDays="sunday, monday"
      />
    </>
  ) : null;
}

const formatDate = (date) => {
  if (date != null) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  } else {
    return console.log("Date is null or undefined");
  }
};
