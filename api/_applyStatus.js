// What an applicant sees when they track their application (status names are set by Admissions
// through /api/applications).
export const STATUS_TEXT = {
  new: 'Received: your application is waiting to be reviewed.',
  reviewing: 'Under review: the Admissions team is checking your documents.',
  incomplete: 'Action needed: some documents are missing. Admissions will contact you.',
  offer: 'Offer made: congratulations! Check your email for your admission letter and joining instructions.',
  waitlist: 'Waiting list: we will contact you if a place becomes available.',
  unsuccessful: 'Unsuccessful: we were not able to offer you a place this time. Admissions can advise on other programmes.',
  withdrawn: 'Withdrawn: this application was withdrawn.',
};
