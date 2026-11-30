const { z } = require('zod');
const timezoneMap = require('./timezoneMap.json');

// Get current date string (YYYY-MM-DD) in a specific timezone
function getCurrentDateInTimezone(timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', { 
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  // en-CA format returns YYYY-MM-DD natively
  return formatter.format(new Date()); 
}

const flightRequestSchema = z.object({
  origin: z.union([z.string().length(3), z.array(z.string().length(3))]),
  destination: z.union([z.string().length(3), z.array(z.string().length(3))]),
  depart_date: z.union([z.string(), z.array(z.string())]),
  return_date: z.string().optional(),
  adults: z.number().int().min(1).max(9),
  children: z.number().int().min(0).max(8),
  cabin_class: z.string().optional()
}).superRefine((data, ctx) => {
  // Passenger limits (Total <= 9)
  if (data.adults + data.children > 9) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Total passengers cannot exceed 9",
    });
  }

  // Validate IATA whitelist and Timezone-aware future dates
  const origins = Array.isArray(data.origin) ? data.origin : [data.origin];
  const departDates = Array.isArray(data.depart_date) ? data.depart_date : [data.depart_date];

  for (let i = 0; i < origins.length; i++) {
    const origin = origins[i];
    const departDate = departDates[i];

    // 1. Validate IATA
    if (!timezoneMap[origin]) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `IATA code ${origin} is not in the approved whitelist.`,
      });
      continue;
    }

    // 2. Timezone-aware date validation
    if (departDate) {
      // Basic regex for YYYY-MM-DD
      if (!/^\d{4}-\d{2}-\d{2}$/.test(departDate)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Date must be in YYYY-MM-DD format",
        });
      } else {
        const localTz = timezoneMap[origin];
        const currentDateLocal = getCurrentDateInTimezone(localTz);
        
        // String comparison works for YYYY-MM-DD format
        if (departDate < currentDateLocal) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Departure date ${departDate} is in the past for timezone ${localTz} (Current local date: ${currentDateLocal})`,
          });
        }
      }
    }
  }
});

function validateFlightRequest(data) {
  return flightRequestSchema.parse(data); // Throws if invalid
}

module.exports = {
  validateFlightRequest
};
