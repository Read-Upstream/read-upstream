// Each person counts once in a book's results: an anonymous record-page rating is not added on top of the
// same person's own review (Dad Book Club, 10 Dec: "Finished 2 of 2" with 1 person there). See src/lib/rating-merge.ts.
import { mergeRatings } from "../src/lib/rating-merge.ts";
const m="m1";
// Jordan's case: an anonymous rating from the record page + his own review; only he came.
let r=mergeRatings([{meeting_id:m,finished:true,stars:3,updated_at:"2026-11-21"}],[{meeting_id:m,person_id:"j",finished:true,stars:3}],[{meeting_id:m,person_id:"j"}]);
if (!(r.length===1)) { console.error("check_rating_merge: FAIL",r); process.exit(1); }
// two came, one reviewed, two phones -> 1 review + 1 phone
r=mergeRatings([{meeting_id:m,finished:true,stars:4,updated_at:"a"},{meeting_id:m,finished:false,stars:null,updated_at:"b"}],[{meeting_id:m,person_id:"x",finished:true,stars:5}],[{meeting_id:m,person_id:"x"},{meeting_id:m,person_id:"y"}]);
if (!(r.length===2)) { console.error("check_rating_merge: FAIL",r); process.exit(1); }
// no attendance marked -> all count
r=mergeRatings([{meeting_id:m,finished:true,stars:4}],[{meeting_id:m,person_id:"x",finished:true,stars:5}],[]);
if (!(r.length===2)) { console.error("check_rating_merge: FAIL"); process.exit(1); }
console.log("check_rating_merge: ok");
