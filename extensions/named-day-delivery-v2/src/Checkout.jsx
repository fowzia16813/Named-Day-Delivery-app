import { useAppMetafields } from "@shopify/ui-extensions/checkout/preact";
import '@shopify/ui-extensions/preact';
import { render } from "preact";
import { useCallback, useMemo, useState } from "preact/hooks";

export default function() {
  render(<Extension />, document.body)
}
console.log("Hello from the Named Day Delivery extension!");
function Extension() {
  // Set a function to handle updating a metafield
  const { applyMetafieldChange } = shopify;
  const metafields = useAppMetafields();
  //Find the delivery date metafield for the checkout
  const [delivery_method_names] = useAppMetafields( {
    type: "shop",
    namespace: "custom",
    key: "delivery_methods",
  });

  // Find the shop metafield by namespace and key
  const [blocked_dates] = useAppMetafields( {
    type: "shop",
    namespace: "custom",
    key: "blocked_dates",
  });

  const [list_dates, setListDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
 
  const metafieldNamespace = "custom";
  const metafieldKey = "delivery_date";

  function getNextAvailableDate(blockedDates) {
    // Step 1: Start from day after tomorrow
    let selectedDate = new Date();
    selectedDate.setDate(selectedDate.getDate() + 2);

    // Helper function to format date as YYYY-MM-DD
    const formatDate = (d) => d.toISOString().split("T")[0];

    // Step 2: Loop until we find a date not in the blocked list
    while (blockedDates.includes(formatDate(selectedDate)) ||  selectedDate.getDay() === 0 || selectedDate.getDay() === 1 ) {
      selectedDate.setDate(selectedDate.getDate() + 1); // move to next day
    }

    // Step 3: Return the available date
    return formatDate(selectedDate);
  }

  // Sets the selected date to today, unless today is Sunday, then it sets it to tomorrow
  useMemo(() => {
      // Exit early if metafields not yet loaded
    if (!blocked_dates?.metafield?.value) {
      return;
    }

    try {
      // Parse the metafield JSON safely
      const blocked = JSON.parse(blocked_dates.metafield.value);
      setListDates(JSON.parse(blocked_dates.metafield.value));

      // Get next available date skipping blocked ones
      const selected = getNextAvailableDate(blocked);
      
      // Update states
      setSelectedDate(selected);
      
    } catch (error) {
      console.error("Error parsing blocked_dates metafield:", error);
    }
  }, [blocked_dates]);

  const handleChangeDate = useCallback((event) => {
    const selectedDate = event.target.value;
    setSelectedDate(selectedDate);

    applyMetafieldChange({
      type: "updateMetafield",
      namespace: metafieldNamespace,
      key: metafieldKey,
      valueType: "string",
      value: selectedDate,
    });
  }, [blocked_dates]);

  const deliveryGroupList = shopify.target.value;

  /* Guard against duplicate rendering of `shipping-option-list.render-after` target for one-time purchase and subscription sections.
   * Calling `applyMetafieldChange()` on the same namespace-key pair from duplicated extensions would otherwise cause an overwrite of the metafield value.
   * Instead of guarding, another approach would be to prefix the metafield key when calling `applyMetafieldChange()`.
   * The Delivery Group List's (shopify.target.value) `groupType` could be used to such effect.
   */
  if (!deliveryGroupList || deliveryGroupList.groupType !== 'oneTimePurchase') {
    return null;
  }

  const { deliveryGroups } = deliveryGroupList;

  // Function to compute if "expected" is selected in any of the delivery groups
  const titleArray =delivery_method_names?.metafield?.value ? JSON.parse(delivery_method_names.metafield.value) : [];

  const isNamedDaySelected = () => {
    const expressHandles = new Set(
        deliveryGroups
          .flatMap(({ deliveryOptions }) =>
            deliveryOptions
              .filter(({ title }) =>
                titleArray.includes(title)
              )
              .map(({ handle }) => handle)
          )
      );
    return deliveryGroups.some(({ selectedDeliveryOption }) =>
        expressHandles.has(selectedDeliveryOption?.handle)
    );
  };
  const tomorrowDate = formatDate(new Date(Date.now() + 86400000));
  const disallowedDates = [...list_dates, `--${tomorrowDate}`].filter(Boolean).join(",");
  
  return (isNamedDaySelected() && list_dates.length > 0 ? (
    <>
      <s-heading>Select a date for delivery</s-heading>
      <s-date-picker
        value={selectedDate}
        onChange={handleChangeDate}
        disallow={disallowedDates}
        disallowDays="sunday, monday"
      />
    </>
  ) : null);
}

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};