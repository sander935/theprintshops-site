#!/usr/bin/env node
/* The Print Shop (Collingwood) — static site generator.
   Run: node build.js  →  writes the full site to ./dist
   Edit the DATA section below to change products, services, copy, FAQs. */
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "dist");
const LIVE = "https://www.theprintshops.ca";
const BASE = process.env.SITE_BASE || LIVE; // canonical/sitemap host
// Customer reviews for the footer strip (edit reviews.json). Only 5-star reviews are shown.
const REVIEWS_DATA = JSON.parse(require("fs").readFileSync(require("path").join(__dirname,"reviews.json"),"utf8"));
const REVIEWS = (REVIEWS_DATA.reviews||[]).filter(r=>Number(r.rating)===5 && String(r.text||"").trim() && String(r.name||"").trim());
// Holiday closure notice. Shows in the bar under the top strip and on the Contact page, and hides
// itself automatically once HOLIDAY.until has passed. Set HOLIDAY = null to remove it entirely.
const HOLIDAY = {
  text: "Closed December 24 at noon. Reopening Monday, January 4, 2027 at 8:00&nbsp;am.",
  until: "2027-01-04T08:00:00-05:00",
  schema: [
    {"@type":"OpeningHoursSpecification","validFrom":"2026-12-24","validThrough":"2026-12-24","opens":"08:00","closes":"12:00"},
    {"@type":"OpeningHoursSpecification","validFrom":"2026-12-25","validThrough":"2027-01-03","opens":"00:00","closes":"00:00"}
  ]
};
const EXPIRE_JS = `<script>(function(e){try{if(e&&Date.now()>=Date.parse(e.getAttribute("data-until")))e.remove()}catch(x){}})(document.currentScript.previousElementSibling)</script>`;
const PHONE = "705 445 2880", TEL = "+17054452880", EMAIL = "info@theprintshops.ca";
const AREAS = ["Collingwood", "The Blue Mountains", "Wasaga Beach", "Thornbury", "Stayner", "Meaford", "Creemore"];
const GEO = { lat: "44.5009", lng: "-80.2169" };

// ---------------------------------------------------------------- DATA
const PRODUCTS = [
  ["business-cards","Business Cards","The first thing you hand over. Make it worth keeping.",
    [["A small card that does real work","Your business card is often the first physical thing a customer keeps from you. We print on heavier stocks that feel substantial in hand, with clean edges and accurate colour so your brand looks the way you intended."],
     ["Finishes that set you apart","Choose a matte or gloss coat for everyday durability, or add a specialty finish when you want the card to make an impression. Double-sided printing gives you room for a logo on one side and the details on the other."]],
    ["Sales and networking","Trades and services","Retail and hospitality","Realtors and agents"],
    [["Stocks","14pt / 16pt / premium"],["Sides","Single or double-sided"],["Coating","Matte, gloss or uncoated"],["Corners","Square or rounded"]]],
  ["brochures","Brochures","Get your message across in a single, well-folded piece.",
    [["Say more without losing them","A brochure gives you space to explain a product, a service or an event without overwhelming the reader. A considered fold guides the eye from the cover through to your call to action."],
     ["Folds for every job","Tri-fold and bi-fold are the workhorses for mailers and handouts. For a heftier piece, gate and Z-folds give you extra panels and a more premium feel. We'll help you pick the fold that fits your content."]],
    ["Product and service overviews","Event and program guides","Menus and price lists","Direct mail"],
    [["Folds","Tri-fold, bi-fold, gate, Z-fold"],["Sizes","Letter, legal, custom"],["Stocks","Text or cover weight"],["Coating","Gloss aqueous available"]]],
  ["flyers","Flyers","Fast, affordable and hard to ignore.",
    [["Reach for reach","Flyers are the quickest way to get a promotion, event or announcement in front of a lot of people for a little money. Bold four-colour printing makes your message pop on the page."],
     ["Go bigger when it counts","Need more room? Print larger and fold to get twice the impact for your budget. Glossy aqueous coating adds shine and a little extra durability for pieces that get handled."]],
    ["Sales and promotions","Grand openings","Community events","Handbills and inserts"],
    [["Sizes","Half-page to 11×17"],["Sides","Single or double-sided"],["Coating","Matte or gloss aqueous"],["Stocks","Text or light cover"]]],
  ["postcards","Postcards","Compact, direct, and built for the mailbox.",
    [["A marketer's favourite","Postcards are small, inexpensive and impossible to leave unopened — there's no envelope in the way. That makes them ideal for targeted mailings, reminders and simple, repeatable campaigns."],
     ["Print heavy, mail smart","We print on sturdy card stock that survives the mail stream and still looks sharp on arrival. Ask us about sizes that qualify for better postage rates."]],
    ["Direct mail campaigns","Appointment reminders","Save-the-dates","Loyalty and offers"],
    [["Sizes","4×6, 5×7, 6×9, custom"],["Stocks","Card weight"],["Sides","Single or double-sided"],["Coating","Matte, gloss or UV"]]],
  ["booklets","Booklets","Programs, catalogues and reports, bound to look the part.",
    [["More pages, more to say","When a single sheet isn't enough, a booklet gives your content room to breathe. Programs, catalogues, reports and manuals all read better bound into a proper piece."],
     ["Printing and binding, together","We plan printing and binding as one job, so your booklet comes together faster and stays consistent from cover to last page. Full-colour interiors on a heavier gloss stock keep graphics crisp."]],
    ["Event programs","Product catalogues","Annual reports","Manuals and guides"],
    [["Binding","Saddle-stitch or bound"],["Pages","In multiples of four"],["Covers","Self or heavier cover stock"],["Interior","B&W or full colour"]]],
  ["sell-sheets","Sell Sheets","One page that answers the question and closes the gap.",
    [["The one-pager that sells","Most customers don't buy on the spot — decisions get made in the days and weeks after. A sell sheet is the leave-behind that keeps working once you've left the room."],
     ["Clear, credible, memorable","A tight layout with the right features, benefits and proof points gives buyers what they need to say yes. Print on a quality stock so it feels as serious as your offer."]],
    ["Sales leave-behinds","Product one-pagers","Line cards","Real estate features"],
    [["Sizes","Letter standard, custom"],["Sides","Single or double-sided"],["Stocks","Text or cover weight"],["Coating","Matte or gloss"]]],
  ["rack-cards","Rack Cards","Slim, standable and built for the display rack.",
    [["Made for the rack","Rack cards fit the standard display racks you find in hotels, visitor centres and lobbies. Their slim shape stands out in a row and travels easily in a pocket or bag."],
     ["A natural fit for the region","For tourism, attractions and local retail around Collingwood and Georgian Bay, rack cards put your offer where visitors are already looking."]],
    ["Tourism and attractions","Hotels and rentals","Restaurants and cafés","Services and clinics"],
    [["Sizes","4×9 standard, custom"],["Sides","Single or double-sided"],["Stocks","Card weight"],["Coating","Matte or gloss"]]],
  ["door-hangers","Door Hangers","Land your offer right on the doorstep.",
    [["No mailbox to compete with","A door hanger goes straight onto the handle, so it's the only message a household sees at that moment. That makes it a strong choice for local, neighbourhood-level marketing."],
     ["Built to be noticed","Print bold on a sturdy stock with a clean die-cut hole so hangers stay put and stay readable. Add a tear-off coupon to give people a reason to keep it."]],
    ["Home services","Restaurants and delivery","Real estate farming","Neighbourhood offers"],
    [["Sizes","Standard hanger, custom"],["Sides","Single or double-sided"],["Stocks","Cover weight"],["Add-ons","Tear-off perforation"]]],
  ["newsletters","Newsletters","Keep members and customers in the loop with something they'll keep.",
    [["A printed piece gets read","Email is easy to ignore. A printed newsletter that lands on a desk or in a mailbox gets picked up, read and often kept — which is exactly what you want for members, clients and community groups."],
     ["Consistent issue after issue","We keep your format, colours and paper consistent from one issue to the next, so your newsletter builds recognition over time. Reorders are quick once the template is set."]],
    ["Associations and clubs","Churches and schools","Client updates","Community groups"],
    [["Sizes","Letter, legal, tabloid"],["Pages","Single sheet to booklet"],["Colour","B&W or full colour"],["Stocks","Text weight"]]],
  ["envelopes","Envelopes","Mail that arrives looking like it means business.",
    [["Match your letterhead","A printed envelope that matches your letterhead signals a professional, put-together business before the recipient has even opened it. We print your logo and return address cleanly and consistently."],
     ["Sizes for every mailing","From standard #10 business envelopes to larger booklet and catalogue sizes, we print the format your mailing calls for, with or without a window."]],
    ["Business correspondence","Invoices and statements","Direct mail","Announcements"],
    [["Sizes","#10, #9, booklet, catalogue"],["Window","With or without"],["Colour","One-colour to full colour"],["Stocks","Standard or premium"]]],
  ["labels","Labels","Not just for products — for anything worth marking.",
    [["One label, many jobs","Labels do more than name a product. Use them for return addresses, warnings, or a quick way to tag specials and sales. Choose a removable static cling when you need to move or peel it clean."],
     ["Durable when you need it","Need extra life out of a label? Glossy paper or vinyl stands up to handling and moisture without stretching the budget. We'll match the stock to where the label ends up."]],
    ["Product and packaging","Shipping and address","Promotions and sales","Warnings and instructions"],
    [["Shapes","Rectangle, round, custom die"],["Stocks","Paper, gloss, vinyl, cling"],["Adhesive","Permanent or removable"],["Format","Sheets or rolls"]]],
  ["carbonless-forms","Carbonless Forms","Keep your paperwork tidy, in duplicate or triplicate.",
    [["Tame the paperwork","Carbonless forms streamline your workflow and cut down on disorder. Invoices, work orders and receipts print in duplicate or triplicate so everyone keeps a copy without a photocopier."],
     ["Numbered and padded to suit","We can sequentially number your forms and pad or book them so they're easy to use in the field or at the counter. Consistent layouts make them quick to fill in."]],
    ["Invoices and receipts","Work and service orders","Estimates and quotes","Delivery slips"],
    [["Parts","2-part or 3-part"],["Binding","Padded, booked or loose"],["Numbering","Sequential available"],["Sizes","Half-page, letter, custom"]]],
];

const SERVICES = [
  ["bindery-finishing","Bindery & Finishing","The steps that turn a stack of sheets into a proper piece.",
    [["Finishing done properly","Printing is only half the job. Cutting, folding, scoring, perforating, drilling, numbering and shrink-wrapping are the details that separate tidy work from rough work, and we look after every one of them."],
     ["Right the first time","We manage every step of the job, so there are fewer hand-offs, tighter quality control and faster turnaround. Your job is checked at every stage before it goes out the door."]],
    ["Cutting & trimming","Folding & scoring","Perforating & drilling","Numbering","Shrink-wrapping","Padding"]],
  ["graphic-design-services","Graphic Design","From concept to design to print — creative and effective.",
    [["No print-ready file? No problem.","Not everyone arrives with finished artwork. Our designers can build a piece from scratch or clean up what you have so it prints exactly as intended — the right size, the right colours, the right resolution."],
     ["Design that's made to print","There's a difference between art that looks good on screen and art that prints well. We design with bleeds, trim and stock in mind from the start, so there are no surprises on press."]],
    ["Logos & branding","Brochure & flyer layout","Business card design","File clean-up & prepress"]],
  ["booklet-binding","Booklet Binding","Saddle-stitch and bound booklets, from programs to catalogues.",
    [["Bound to last","From thin programs to thick catalogues, we print and bind booklets to the same standard, so the whole job stays consistent."],
     ["The right binding for the page count","Saddle-stitch suits lighter booklets, while heavier pieces call for a sturdier bound edge. We'll recommend the binding that matches your page count and how the booklet will be used."]],
    ["Saddle-stitch","Bound booklets","Programs & catalogues","Manuals & reports"]],
  ["printing-copying-services","Printing & Copying","Short runs, long runs, colour and black-and-white.",
    [["Everyday printing on a deadline","Sometimes you just need clean copies, fast. We handle everyday printing and copying in colour and black-and-white, from a handful of pages to long production runs."],
     ["A full-service printer","The Print Shop is a full-service printer, which means we can do just about anything — and if a job needs finishing or binding, it's already here."]],
    ["Colour copies","Black & white copies","Short-run digital","Long-run production"]],
];

const FAQ = {
  "business-cards":[["How much do business cards cost in Collingwood?","Pricing depends on quantity, stock and finish. Most orders start with a box of 100 to 250 cards. Request a free estimate and we'll give you a firm price, usually the same day."],["How fast can I get business cards printed?","For print-ready files, standard turnaround is a few business days. Ask about a rush if you need them sooner — because we print locally in Collingwood, there's no shipping wait."],["Can you design my business card, or do I need a finished file?","Both work. Send a print-ready file, or have our in-house designers build the card for you."]],
  "brochures":[["What brochure folds do you offer?","Tri-fold and bi-fold are the most common, with gate and Z-folds for a more premium piece. We'll recommend the fold that fits your content and budget."],["What's the minimum order for brochures?","We print short and long runs. Tell us your quantity and we'll quote it — small runs are no problem for a local shop."]],
  "flyers":[["How quickly can flyers be printed?","Flyers are one of our fastest products. With a print-ready file, most runs are ready in a few business days, with rush options available."],["Can I print double-sided flyers with a gloss coat?","Yes. Single or double-sided, with matte or gloss aqueous coating to make the colour pop."]],
  "postcards":[["Do you handle postcard mailings?","We print postcards on sturdy, mail-ready card stock. Ask us about sizes that qualify for better postage rates for your campaign."],["What's the best postcard size for direct mail?","4×6 and 5×7 are popular and cost-effective. We'll help you pick a size that balances impact and postage."]],
  "booklets":[["What binding do you use for booklets?","Saddle-stitch for lighter booklets and bound edges for thicker pieces. Page count must be in multiples of four. We look after both the printing and the binding."],["Can you print full-colour booklet interiors?","Yes — black-and-white or full colour, on text or heavier gloss stock for sharp graphics."]],
  "sell-sheets":[["What is a sell sheet used for?","A sell sheet is a single-page leave-behind that keeps selling after the conversation — features, benefits and proof on one page."],["Can you print sell sheets double-sided?","Yes, single or double-sided on text or cover weight, with a matte or gloss finish."]],
  "rack-cards":[["What size are rack cards?","The standard is 4×9, which fits display racks in hotels, visitor centres and lobbies. Custom sizes are available."],["Are rack cards good for Collingwood tourism businesses?","Very. For attractions, hotels and restaurants around Collingwood and Georgian Bay, rack cards put your offer where visitors already look."]],
  "door-hangers":[["Are door hangers effective for local marketing?","Yes — a door hanger is the only message on the handle, with no mailbox to compete with. Add a tear-off coupon to give people a reason to keep it."]],
  "newsletters":[["Can you print and mail a recurring newsletter?","We print newsletters in formats from a single sheet to a bound booklet, and keep your layout consistent issue to issue so reorders are quick."]],
  "envelopes":[["Can you print envelopes to match my letterhead?","Yes. We print your logo and return address on #10, booklet and catalogue sizes, with or without a window, to match your stationery."]],
  "labels":[["What kinds of labels can you print?","Product, shipping, address and promotional labels in paper, gloss, vinyl or static cling, with permanent or removable adhesive, on sheets or rolls."]],
  "carbonless-forms":[["Do you print carbonless (NCR) forms?","Yes — invoices, work orders and receipts in 2-part or 3-part sets, padded or booked, with sequential numbering available."]],
  "bindery-finishing":[["What finishing services do you offer?","Cutting, folding, scoring, perforating, drilling, numbering and shrink-wrapping. We handle all of it, so your job is finished properly and fast."]],
  "booklet-binding":[["What booklet binding options are available?","Saddle-stitch and bound booklets, from thin programs to thick catalogues."]],
  "graphic-design-services":[["Can you design my print project from scratch?","Yes. Our designers can build a piece from scratch or clean up your file so it prints exactly as intended, with the right bleeds, trim and resolution."]],
  "printing-copying-services":[["Do you do short-run and same-day copying?","Yes — colour and black-and-white copying and printing, from a few pages to long production runs, as a full-service local printer."]],
};


// Home page questions (also published as FAQPage markup).
const HOME_FAQ = [
  ["Where is The Print Shop in Collingwood?","We're at 26 Ronell Crescent, Collingwood, Ontario L9Y 4J7, open Monday to Friday, 8:00 am to 5:00 pm. Customers come to us from across southern Georgian Bay, including The Blue Mountains, Wasaga Beach, Thornbury, Stayner, Meaford and Creemore."],
  ["What does The Print Shop print?","Business cards, brochures, flyers, postcards, booklets, sell sheets, rack cards, door hangers, newsletters, envelopes, labels and carbonless forms, plus bindery and finishing, booklet binding, graphic design and everyday printing and copying."],
  ["How do I get a price for a print job?","Request a free estimate online or call 705 445 2880. Tell us the product, quantity, size and finish, and we usually reply with a price the same business day."],
  ["How do I send my print files?","Upload them on our Send a file page. We take PDF, Illustrator, EPS, InDesign packages, Photoshop, images, Word and PowerPoint files, up to 500 MB each. You'll get an on-screen and email confirmation once they arrive."],
  ["Do you print files exactly as supplied?","Yes. We print your file as supplied, so check spelling, dates and contact details before you send it. We check print quality on press, and if anything looks off we'll contact you before the job goes out."],
  ["Can you design my print job?","Yes. Our graphic design service can build a piece from scratch or clean up your file so it prints properly, with the right size, bleed, colours and resolution."],
  ["Can I pick up my order in Collingwood?","Yes. Orders are ready for pickup at our shop on Ronell Crescent, with no shipping wait. Ask about delivery when you request your quote."],
  ["Can you handle a rush print job?","Often, yes. Call 705 445 2880 with your deadline and we'll tell you what's possible before you commit."],
];

// Towns around Collingwood that the shop serves (one page each under /areas/).
const TOWNS = [
  {slug:"the-blue-mountains", name:"The Blue Mountains", short:"Blue Mountains", drive:"about 15 minutes",
   lede:"Printing for resorts, rentals, restaurants and shops across The Blue Mountains, from a local print shop just down the road in Collingwood.",
   local:"Businesses around Blue Mountain Village, Craigleith and the Georgian Peaks area run on visitors, and visitors pick up paper: rack cards in the lobby, menus on the table, a welcome booklet in the chalet. When the season turns, you need those pieces fast and you need them right. Our shop is about 15 minutes away on Ronell Crescent in Collingwood, so there is no shipping wait and no guessing who to call.",
   picks:["rack-cards","brochures","booklets","business-cards","postcards","labels"],
   faq:[["Do you print for businesses in The Blue Mountains?","Yes. We print for resorts, short-term rentals, restaurants, shops and trades across The Blue Mountains, including Blue Mountain Village and Craigleith. Our shop is about 15 minutes away in Collingwood."],["Can you print rental welcome booklets and rack cards?","Yes. Welcome booklets, house guides and rack cards for rental properties and hospitality businesses are a regular job for us. Send your file or ask our designers to lay it out."]]},
  {slug:"wasaga-beach", name:"Wasaga Beach", short:"Wasaga Beach", drive:"about 20 minutes",
   lede:"Printing for Wasaga Beach businesses, events and summer promotions, from a full-service print shop about 20 minutes away in Collingwood.",
   local:"Wasaga Beach businesses have a short, busy season and a lot to say in it. Flyers for the long weekend, rack cards for the visitor racks, door hangers for a new service, postcards for the off-season. We print all of it in Collingwood, about 20 minutes from the beach, so your order is ready for pickup without a shipping delay.",
   picks:["flyers","rack-cards","door-hangers","postcards","business-cards","sell-sheets"],
   faq:[["Do you print for businesses in Wasaga Beach?","Yes. We print flyers, rack cards, door hangers, postcards and business cards for Wasaga Beach businesses and events. Our shop is about 20 minutes away in Collingwood."],["Can I order without driving to Collingwood twice?","Yes. Request your quote online and upload your files on our Send a file page, then make one trip to pick up the finished job, or ask about delivery."]]},
  {slug:"thornbury", name:"Thornbury", short:"Thornbury", drive:"about 20 minutes",
   lede:"Printing for Thornbury shops, restaurants, makers and real estate, from a local print shop about 20 minutes away in Collingwood.",
   local:"Thornbury's main street, harbour and orchards keep a lot of small businesses busy. Labels for products, menus and table pieces for restaurants, feature sheets for real estate, business cards for everyone. We print them in Collingwood, about 20 minutes east, and you deal with the same people from quote to pickup.",
   picks:["labels","brochures","sell-sheets","business-cards","rack-cards","envelopes"],
   faq:[["Do you print product labels for Thornbury businesses?","Yes. We print product, packaging and promotional labels on paper, gloss, vinyl or static cling, on sheets or rolls. Tell us where the label ends up and we'll match the stock."],["How far is The Print Shop from Thornbury?","About 20 minutes. We're at 26 Ronell Crescent in Collingwood, open Monday to Friday, 8:00 am to 5:00 pm."]]},
  {slug:"meaford", name:"Meaford", short:"Meaford", drive:"about 35 minutes",
   lede:"Printing for Meaford businesses, farms, groups and events, from a full-service print shop in Collingwood.",
   local:"For Meaford businesses and organizations, a reliable printer saves the trip to the city. Carbonless forms for the shop or the farm, newsletters for a club or congregation, envelopes and letterhead for the office, programs for an event. We're about 35 minutes away in Collingwood, and most of the job can be handled online before you pick it up.",
   picks:["carbonless-forms","newsletters","envelopes","booklets","business-cards","labels"],
   faq:[["Do you print carbonless forms for Meaford businesses?","Yes. Invoices, work orders and receipts in 2-part or 3-part sets, padded or booked, with sequential numbering available."],["Can I send my files from Meaford?","Yes. Upload them on our Send a file page, up to 500 MB per file, and you'll get a confirmation email once they arrive."]]},
  {slug:"stayner", name:"Stayner", short:"Stayner", drive:"about 15 minutes",
   lede:"Printing for Stayner and Clearview businesses, trades, schools and groups, from a local print shop about 15 minutes away in Collingwood.",
   local:"Stayner and the rest of Clearview Township are full of trades, farms, schools and community groups that need practical print: forms that hold up on a job site, door hangers for a new service area, newsletters and programs for the school or the arena. Our Collingwood shop is about 15 minutes up the road.",
   picks:["carbonless-forms","door-hangers","business-cards","newsletters","flyers","booklets"],
   faq:[["Do you print for businesses in Stayner and Clearview?","Yes. We print forms, door hangers, business cards, newsletters and flyers for businesses, trades, schools and groups across Clearview Township. Our shop is about 15 minutes away in Collingwood."],["Do you print numbered work orders?","Yes. Carbonless work orders and invoices can be sequentially numbered and padded or booked so they're easy to use in the truck or at the counter."]]},
  {slug:"creemore", name:"Creemore", short:"Creemore", drive:"about 25 minutes",
   lede:"Printing for Creemore shops, makers, events and groups, from a local print shop in Collingwood.",
   local:"Creemore's shops, makers and festivals need print that looks as good as the village does: labels for products, postcards and rack cards for visitors, flyers and programs for events. We print it all in Collingwood, about 25 minutes north, with design help if you need it.",
   picks:["labels","postcards","rack-cards","flyers","booklets","business-cards"],
   faq:[["Do you print for Creemore businesses and events?","Yes. We print labels, postcards, rack cards, flyers and event programs for Creemore businesses and groups. Our shop is about 25 minutes away in Collingwood."],["Can you help design an event program?","Yes. Our designers can lay out programs and booklets from your content, then we print and bind them in the same shop."]]},
];

// ---------------------------------------------------------------- helpers
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const L = (root, p) => p === "" ? root + "index.html" : root + p + "index.html";
const write = (rel, html) => { const full = path.join(OUT, rel); fs.mkdirSync(path.dirname(full), {recursive:true}); fs.writeFileSync(full, html); };
const ld = o => '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2) + '\n</script>';
const urlFor = rel => "/" + rel.replace(/index\.html$/,"");

function localbusiness(){ return {"@context":"https://schema.org","@type":"LocalBusiness","@id":BASE+"/#business","name":"The Print Shop (Collingwood) Ltd.","alternateName":"The Print Shop Collingwood","description":"Commercial printer and print shop in Collingwood, Ontario since 1980. Business cards, brochures, flyers, postcards, booklets, labels and carbonless forms, plus bindery, finishing and graphic design for businesses across southern Georgian Bay.","url":BASE+"/","telephone":"+1-705-445-2880","email":EMAIL,"image":BASE+"/og-image.png","logo":BASE+"/brand/logo-landscape.png","priceRange":"$$","foundingDate":"1980","founder":{"@type":"Person","name":"Michael Donovan"},"address":{"@type":"PostalAddress","streetAddress":"26 Ronell Crescent","addressLocality":"Collingwood","addressRegion":"ON","postalCode":"L9Y 4J7","addressCountry":"CA"},"geo":{"@type":"GeoCoordinates","latitude":GEO.lat,"longitude":GEO.lng},"hasMap":"https://www.google.com/maps/search/?api=1&query=The%20Print%20Shop%20Collingwood&query_place_id=ChIJHxYPoP17KogRkQ2E64qxoZU","areaServed":AREAS.map(a=>({"@type":"City","name":a})),"knowsAbout":["Commercial printing","Digital printing","Business card printing","Brochure printing","Flyer printing","Booklet printing and binding","Label printing","Carbonless forms","Bindery and finishing","Graphic design for print"],"hasOfferCatalog":{"@type":"OfferCatalog","name":"Printing services","itemListElement":PRODUCTS.map(p=>({"@type":"Offer","itemOffered":{"@type":"Service","name":p[1]+" printing","url":BASE+"/printing/"+p[0]+"/"}})).concat(SERVICES.map(x=>({"@type":"Offer","itemOffered":{"@type":"Service","name":x[1],"url":BASE+"/services/"+x[0]+"/"}})))},"openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"],"opens":"08:00","closes":"17:00"}],...(HOLIDAY?{"specialOpeningHoursSpecification":HOLIDAY.schema}:{}),"slogan":"Good service at a fair price."}; }
const crumb = trail => ({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":trail.map((t,i)=>({"@type":"ListItem","position":i+1,"name":t[0],...(t[1]?{"item":BASE+t[1]}:{})}))});
const faqpage = items => ({"@context":"https://schema.org","@type":"FAQPage","mainEntity":items.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))});
const productSchema = (n,d,u) => ({"@context":"https://schema.org","@type":"Product","name":n,"description":d,"url":BASE+u,"category":"Printing","brand":{"@type":"Brand","name":"The Print Shop (Collingwood) Ltd."},"offers":{"@type":"Offer","availability":"https://schema.org/InStock","priceCurrency":"CAD","seller":{"@id":BASE+"/#business"},"areaServed":"Collingwood, Ontario"}});
const serviceSchema = (n,d,u) => ({"@context":"https://schema.org","@type":"Service","name":n,"description":d,"url":BASE+u,"serviceType":n,"provider":{"@id":BASE+"/#business"},"areaServed":AREAS.map(a=>({"@type":"City","name":a}))});

function metaBlock(canonical, title, desc, extraLd){
  const ogimg = BASE+"/og-image.png";
  const t=[`<link rel="canonical" href="${canonical}">`,`<meta property="og:type" content="website">`,`<meta property="og:site_name" content="The Print Shop (Collingwood) Ltd.">`,`<meta property="og:title" content="${esc(title)}">`,`<meta property="og:description" content="${esc(desc)}">`,`<meta property="og:url" content="${canonical}">`,`<meta property="og:image" content="${ogimg}">`,`<meta property="og:image:width" content="1200">`,`<meta property="og:image:height" content="630">`,`<meta property="og:image:alt" content="The Print Shop, Collingwood, Ontario. Printing since 1980.">`,`<meta property="og:locale" content="en_CA">`,`<meta name="twitter:card" content="summary_large_image">`,`<meta name="twitter:title" content="${esc(title)}">`,`<meta name="twitter:description" content="${esc(desc)}">`,`<meta name="twitter:image" content="${ogimg}">`,`<meta name="geo.region" content="CA-ON">`,`<meta name="geo.placename" content="Collingwood">`,`<meta name="robots" content="index,follow,max-image-preview:large">`];
  extraLd.forEach(o=>t.push(ld(o)));
  return t.join("\n");
}
function faqHtml(items){
  const rows = items.map(([q,a])=>`      <details class="faq-item">
        <summary>${esc(q)}</summary>
        <div class="faq-a"><p>${esc(a)}</p></div>
      </details>`).join("\n");
  return `
<section class="faq" aria-labelledby="faq-h">
  <div class="wrap">
    <p class="eyebrow">COMMON QUESTIONS</p>
    <h2 class="h-sec" id="faq-h">Questions, answered.</h2>
    <div class="faq-list">
${rows}
    </div>
  </div>
</section>`;
}

// Google Analytics (GA4). Runs on the live domain only, so previews don't count as visits.
// window.gtag also makes tpsLead() record each quote request as a generate_lead event.
const GA_ID = "G-N8VE2GSYT1";
const GA = `<script>
if(location.hostname==='www.theprintshops.ca'){
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){dataLayer.push(arguments);};
  gtag('js',new Date());
  gtag('config','${GA_ID}',{allow_google_signals:false,allow_ad_personalization_signals:false});
  (function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${GA_ID}';document.head.appendChild(s);})();
}
</script>`;

function head(root, title, desc, canonical, extraLd){
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="0dFW593F_ayFg4I7EW3es2Ng_O3kQEfR9T-mKhEp3zo">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
${metaBlock(canonical,title,desc,extraLd)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#1a1a1a">
<link rel="stylesheet" href="${root}assets/style.css">
${GA}
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<div class="colourbar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>`;
}

function header(root){
  // Menu shows the five core products; the rest live on All Products.
  const prod = PRODUCTS.slice(0,5).map(p=>`        <a href="${L(root,"printing/"+p[0]+"/")}">${p[1]}</a>`).join("\n");
  const svc = SERVICES.map(s=>`        <a href="${L(root,"services/"+s[0]+"/")}">${s[1]}</a>`).join("\n");
  return `
<div class="topbar">
  <div class="wrap">
    <div>Here to help — <a href="tel:${TEL}">705&nbsp;445&nbsp;2880</a></div>
    <div>Open Monday to Friday<span class="sep">·</span>8:00&nbsp;am – 5:00&nbsp;pm</div>
  </div>
</div>${HOLIDAY?`
<div class="holiday" role="note" data-until="${HOLIDAY.until}"><div class="wrap"><b>Holiday hours</b> ${HOLIDAY.text}</div></div>${EXPIRE_JS}`:""}
<header class="site">
  <div class="wrap nav">
    <a class="brand" href="${L(root,'')}" aria-label="The Print Shop Collingwood, home">
      <img class="logo" src="${root}brand/logo-landscape.svg" width="242" height="54" alt="The Print Shop (Collingwood) Ltd.">
    </a>
    <button class="navtoggle" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav class="menu" id="menu" aria-label="Primary">
      <div class="drop">
        <a href="${L(root,'printing/')}">Products <span class="caret" aria-hidden="true"></span></a>
        <div class="drop-menu">
${prod}
          <div class="div"></div>
          <a class="all" href="${L(root,'printing/')}">View all products</a>
        </div>
      </div>
      <div class="drop">
        <a href="${L(root,'services/')}">Services <span class="caret" aria-hidden="true"></span></a>
        <div class="drop-menu">
${svc}
          <div class="div"></div>
          <a class="all" href="${L(root,'services/')}">View all services</a>
        </div>
      </div>
      <a href="${L(root,'feature/about-us/')}">About</a>
      <a href="${L(root,'send-a-file/')}">Send a file</a>
      <a href="${L(root,'contact-us/')}">Contact</a>
      <a class="btn sm navcta" href="${L(root,'printing/custom-printing/')}">Get an estimate</a>
    </nav>
  </div>
</header>`;
}

function reviewStrip(){
  const esc=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  // Manual reviews from reviews.json render into the page; live Google reviews are added by /assets/reviews.js.
  const card=r=>`<figure class="rv-card"><span class="rv-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><blockquote><p>${esc(String(r.text).trim())}</p></blockquote><figcaption><b>${esc(String(r.name).trim())}</b><span>Google review</span></figcaption></figure>`;
  return `<section class="rv" id="reviews" aria-labelledby="rvTitle" data-src="/api/reviews/">
  <div class="wrap rv-head">
    <div class="rv-title">
      <span class="rv-stars" aria-hidden="true">★★★★★</span>
      <h2 id="rvTitle">5-star rated on Google</h2>
      <p class="rv-sum" hidden></p>
    </div>
    <div class="rv-cta">
      <a class="rv-link" href="${esc(REVIEWS_DATA.googleReviewsUrl)}" target="_blank" rel="noopener">Read our reviews</a>
      <a class="btn sm rv-btn" href="${esc(REVIEWS_DATA.writeReviewUrl)}" target="_blank" rel="noopener">Leave a review</a>
    </div>
  </div>
  <div class="rv-viewport" role="region" aria-label="Customer reviews" tabindex="0"${REVIEWS.length?"":" hidden"}>
    <div class="rv-track">${REVIEWS.map(card).join("")}</div>
  </div>
  <p class="wrap rv-attr" hidden>Reviews from Google Maps</p>
</section>`;
}

function footer(root){
  return `
<footer>
${reviewStrip()}
  <div class="wrap">
    <div class="foot">
      <div class="foot-id">
        <a class="brand" href="${L(root,'')}">
          <img class="logo" src="${root}brand/logo-landscape.svg" width="242" height="54" alt="The Print Shop (Collingwood) Ltd." loading="lazy">
        </a>
        <address class="addr">
          <span class="nw">26 Ronell Crescent,</span> <span class="nw">Collingwood, Ontario&nbsp; L9Y&nbsp;4J7</span><br>
          <a href="tel:${TEL}">${PHONE}</a><span class="sep" aria-hidden="true">·</span><a href="mailto:${EMAIL}">${EMAIL}</a>
        </address>
        <p class="serving">Printing for Collingwood, The Blue Mountains, Wasaga Beach, Thornbury, Meaford, Stayner and Creemore. <a href="${L(root,'areas/')}">Areas we serve</a></p>
      </div>
      <nav class="fnav" aria-label="Footer">
        <a href="${L(root,'printing/')}">Products</a>
        <a href="${L(root,'services/')}">Services</a>
        <a href="${L(root,'feature/about-us/')}">About</a>
        <a href="${L(root,'send-a-file/')}">Send a file</a>
        <a href="${L(root,'printing/custom-printing/')}">Get an estimate</a>
        <a href="${L(root,'contact-us/')}">Contact</a>
      </nav>
    </div>
    <div class="legal">
      <span>© 2026 The Print Shop (Collingwood) Ltd. Printing in Collingwood since 1980.</span>
      <span class="legal-links">
        <a href="${L(root,'terms/')}">Terms</a>
        <a href="${L(root,'privacy/')}">Privacy</a>
        <a class="credit" href="https://redashmedia.ca" target="_blank" rel="noopener">Created by RedAsh Media</a>
      </span>
    </div>
  </div>
  <div class="colourbar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
</footer>
<script src="/assets/reviews.js" defer></script>`;
}

const NAVJS = `
<script>
(function(){
  var btn=document.querySelector('.navtoggle');
  var menu=document.getElementById('menu');
  if(btn&&menu){
    btn.addEventListener('click',function(){
      var open=menu.classList.toggle('open');
      btn.setAttribute('aria-expanded',open?'true':'false');
    });
  }
})();
</script>`;

// ---------------------------------------------------------------- quote pop-up (modal)
const QM_OPTS = PRODUCTS.map(p=>`<option value="${p[1]}">${p[1]}</option>`).join("");
const QM_NAMES = JSON.stringify(Object.fromEntries(PRODUCTS.map(p=>[p[0],p[1]])));
// Lead-source tracking. Records where a visitor came from (UTM tags, ad click IDs,
// or the referring site) on first and latest visit, kept in the browser for 90 days,
// and sends it with any quote request so the shop can see which marketing works.
const ATTRJS = `<script>
(function(){
  var K=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid','msclkid'];
  var DAY=86400000, TTL=90*DAY, SE=['google.','bing.','duckduckgo.','yahoo.','ecosia.','search.brave.'];
  function get(k){try{var v=JSON.parse(localStorage.getItem(k)||'null');if(v&&v.ts&&(Date.now()-v.ts)<TTL)return v;}catch(e){}return null;}
  function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  var q={};try{var p=new URLSearchParams(location.search);K.forEach(function(k){var x=p.get(k);if(x)q[k]=x.slice(0,200);});}catch(e){}
  var ref='';try{if(document.referrer){var h=new URL(document.referrer).hostname;if(h&&h!==location.hostname)ref=h;}}catch(e){}
  function touch(){
    var src=q.utm_source||(q.gclid?'google':q.fbclid?'facebook':q.msclkid?'bing':ref)||'(direct)';
    var med=q.utm_medium||((q.gclid||q.msclkid)?'cpc':q.fbclid?'paid_social':ref?(SE.some(function(s){return ref.indexOf(s)>-1;})?'organic':'referral'):'(none)');
    var t={ts:Date.now(),source:src,medium:med,campaign:q.utm_campaign||'',term:q.utm_term||'',content:q.utm_content||'',landing:location.pathname,referrer:ref};
    ['gclid','fbclid','msclkid'].forEach(function(k){if(q[k])t[k]=q[k];});
    return t;
  }
  var fresh=Object.keys(q).length>0||!!ref;
  if(!get('tps_ft'))put('tps_ft',touch());
  if(fresh||!get('tps_lt'))put('tps_lt',touch());
  // Visit history: session count, pages viewed this visit and time actually spent looking at them.
  var now=Date.now(), SESS=1800000, sc=get('tps_sc')||{ts:now,n:0}, ss=null;
  try{ss=JSON.parse(localStorage.getItem('tps_ss')||'null');}catch(e){}
  if(!ss||!ss.j||now-ss.last>SESS){sc.n=(sc.n||0)+1;sc.ts=now;ss={last:now,eng:0,j:[]};}
  put('tps_sc',sc);
  ss.j.push({p:location.pathname,t:0}); if(ss.j.length>15)ss.j.shift();
  var cur=ss.j.length-1, vis=document.visibilityState==='visible'?Date.now():null;
  function save(){var t=Date.now();if(vis){var d=t-vis;ss.eng+=d;ss.j[cur].t+=d;vis=t;}ss.last=t;try{localStorage.setItem('tps_ss',JSON.stringify(ss));}catch(e){}}
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){save();vis=null;}else vis=Date.now();});
  window.addEventListener('pagehide',save); save();
  window.tpsAttribution=function(){
    var f=get('tps_ft')||{},l=get('tps_lt')||{};
    var ago=f.ts?String(Math.round((Date.now()-f.ts)/DAY)):'';
    return {source:l.source||'',medium:l.medium||'',campaign:l.campaign||'',term:l.term||'',content:l.content||'',
      landing:l.landing||'',referrer:l.referrer||'',gclid:l.gclid||'',fbclid:l.fbclid||'',msclkid:l.msclkid||'',
      first_source:f.source||'',first_medium:f.medium||'',first_campaign:f.campaign||'',first_landing:f.landing||'',
      first_days_ago:ago,submitted_from:location.pathname,
      visits:String(sc.n||1),engaged_seconds:(save(),String(Math.round(ss.eng/1000))),
      journey:ss.j.map(function(x){return x.p+' ('+Math.round(x.t/1000)+'s)';}).join(' > ')};
  };
  window.tpsSourceLine=function(a){
    return 'Source: '+(a.source||'(unknown)')+' / '+(a.medium||'')+(a.campaign?' / '+a.campaign:'')+(a.landing?' (landed on '+a.landing+')':'');
  };
  window.tpsLead=function(form,product){try{
    if(window.gtag)window.gtag('event','generate_lead',{form_name:form,product:product||''});
    if(window.fbq)window.fbq('track','Lead');
    if(window.va)window.va('event',{name:'Quote request',data:{form:form}});
  }catch(e){}};
})();
</script>`;
const MODAL = `
<div class="qm-overlay" id="qmOverlay" role="dialog" aria-modal="true" aria-labelledby="qmTitle" aria-hidden="true">
  <div class="qm" role="document">
    <div class="colourbar" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    <button class="qm-close" id="qmClose" type="button" aria-label="Close">&times;</button>
    <div class="qm-inner">
      <h2 id="qmTitle">Get a free estimate</h2>
      <p class="qm-sub">Tell us what you need and we'll reply with a fair price — usually the same day.</p>
      <form id="qmForm" novalidate>
        <div class="hp" aria-hidden="true"><label>Leave this empty<input id="qm_website" type="text" tabindex="-1" autocomplete="off"></label></div>
        <div class="two">
          <div class="field"><label for="qm_name">Name <span class="req">*</span></label><input id="qm_name" type="text" autocomplete="name"></div>
          <div class="field"><label for="qm_phone">Phone <span class="req">*</span></label><input id="qm_phone" type="tel" autocomplete="tel"></div>
        </div>
        <div class="field"><label for="qm_email">Email <span class="req">*</span></label><input id="qm_email" type="email" autocomplete="email"></div>
        <div class="field"><label for="qm_product">Product</label><select id="qm_product"><option value="">Select a product…</option>${QM_OPTS}<option value="Other / custom">Other / custom</option></select></div>
        <div class="field"><label for="qm_details">What do you need? <span class="req">*</span></label><textarea id="qm_details" placeholder="Quantity, size, finish, deadline…"></textarea></div>
        <div class="field"><span class="sf-label">Artwork</span><div id="qmFiles"></div></div>
        <button class="btn solid" type="submit">Request my estimate</button>
        <div class="qm-msg" id="qmMsg"></div>
        <p class="qm-call">Prefer to call? <a href="tel:+17054452880">705 445 2880</a></p>
      </form>
    </div>
  </div>
</div>
${ATTRJS}
<script src="/assets/upload-widget.js" defer></script>
<script>
(function(){
  var ov=document.getElementById('qmOverlay'); if(!ov) return;
  var qmUp=null;
  function up(){ if(!qmUp&&window.TPSUpload){var el=document.getElementById('qmFiles');if(el)qmUp=window.TPSUpload.mount(el,{compact:true});} return qmUp; }
  document.addEventListener('DOMContentLoaded',up);
  var form=document.getElementById('qmForm'), msg=document.getElementById('qmMsg'), sel=document.getElementById('qm_product');
  var names=${QM_NAMES}, lastFocus=null;
  function openModal(slug){
    lastFocus=document.activeElement;
    if(slug&&sel){var want=names[slug]||slug;for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===want){sel.selectedIndex=i;break;}}}
    ov.classList.add('open');ov.setAttribute('aria-hidden','false');document.body.classList.add('qm-lock');
    var n=document.getElementById('qm_name');if(n)n.focus();
    try{localStorage.setItem('tps_quote_seen',String(Date.now()));}catch(e){}
  }
  function closeModal(){ov.classList.remove('open');ov.setAttribute('aria-hidden','true');document.body.classList.remove('qm-lock');if(lastFocus&&lastFocus.focus)lastFocus.focus();}
  window.openQuoteModal=openModal;
  document.getElementById('qmClose').addEventListener('click',closeModal);
  ov.addEventListener('click',function(e){if(e.target===ov)closeModal();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('open'))closeModal();});
  document.addEventListener('click',function(e){
    var a=e.target.closest?e.target.closest('a[href*="printing/custom-printing/"]'):null;
    if(a){e.preventDefault();var m=a.getAttribute('href').match(/[?&]product=([^&]+)/);openModal(m?decodeURIComponent(m[1]):'');}
  });
  var onQuote=/\\/printing\\/custom-printing\\//.test(location.pathname);
  if(!onQuote){
    var seen=0;try{seen=parseInt(localStorage.getItem('tps_quote_seen')||'0',10);}catch(e){}
    if(!seen||(Date.now()-seen)>604800000){setTimeout(function(){if(!ov.classList.contains('open'))openModal('');},18000);}
  }
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var name=document.getElementById('qm_name').value.trim();
    var email=document.getElementById('qm_email').value.trim();
    var phone=document.getElementById('qm_phone').value.trim();
    var details=document.getElementById('qm_details').value.trim();
    if(!name||!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)||!phone||!details){msg.innerHTML='Please add your name, a valid email, phone, and what you need.';msg.classList.add('show');return;}
    var product=sel?sel.value:'';
    var btn=form.querySelector('button[type=submit]');
    var u=up(), sent={sid:'',ok:[],failed:[]};
    if(u&&u.busy())return;
    function filesNote(){
      var t=sent.ok.length?' '+sent.ok.length+' file'+(sent.ok.length>1?'s':'')+' attached.':'';
      if(sent.failed.length)t+=' '+sent.failed.length+' file'+(sent.failed.length>1?'s':'')+' didn\\'t upload. Please send '+(sent.failed.length>1?'them':'it')+' on our <a href="/send-a-file/" style="color:var(--red)">Send a file</a> page.';
      return t;
    }
    function done(j){
      form.reset(); if(u)u.reset();
      msg.innerHTML='Thanks — we have your request and will reply with a price, usually the same business day.'+filesNote()+(j&&j.confirmed?' A confirmation email listing your files is on its way.':'')+' Questions? Call <a href="tel:+17054452880" style="color:var(--red)">705 445 2880</a>.';
      msg.classList.add('show');
    }
    var attr=window.tpsAttribution?window.tpsAttribution():{};
    if(window.tpsLead)window.tpsLead('Website pop-up',product);
    function fallback(){
      var body='Quote request from the website pop-up:%0D%0A%0D%0A'
        +'Name: '+encodeURIComponent(name)+'%0D%0A'
        +'Email: '+encodeURIComponent(email)+'%0D%0A'
        +'Phone: '+encodeURIComponent(phone)+'%0D%0A'
        +'Product: '+encodeURIComponent(product)+'%0D%0A%0D%0A'
        +'Details:%0D%0A'+encodeURIComponent(details)
        +(sent.ok.length?'%0D%0A%0D%0AFiles uploaded on the website: '+encodeURIComponent(sent.ok.map(function(f){return f.name;}).join(', ')):'')
        +(window.tpsSourceLine?'%0D%0A%0D%0A'+encodeURIComponent(window.tpsSourceLine(attr)):'');
      msg.innerHTML='Thanks — your email app is opening with the request ready to send. Prefer to call? <a href="tel:+17054452880" style="color:var(--red)">705 445 2880</a>.';
      msg.classList.add('show');
      window.location.href='mailto:info@theprintshops.ca?subject=Quote%20request&body='+body;
    }
    btn.disabled=true;msg.classList.add('show');
    msg.innerHTML=(u&&u.count())?'Uploading your files… please keep this open.':'Sending…';
    ((u&&u.count())?u.upload({name:name,email:email}):Promise.resolve(null)).then(function(r){
      if(r)sent=r; msg.innerHTML='Sending…';
      return fetch('/api/quote/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        source:'Website pop-up',name:name,email:email,phone:phone,product:product,details:details,
        website:(document.getElementById('qm_website')||{}).value||'',attribution:attr,sid:sent.sid,files:sent.ok
      })}).then(function(r){return r.json().catch(function(){return {};});})
        .then(function(j){if(j&&j.ok)done(j);else fallback();});
    }).catch(fallback)
      .then(function(){btn.disabled=false;});
  });
})();
</script>`;

// ---------------------------------------------------------------- pages
function buildHome(){
  const root="";
  const rows = PRODUCTS.map(p=>`      <a class="prod" href="${L(root,'printing/'+p[0]+'/')}">
        <span class="name">${p[1]}</span>
        <span class="desc">${p[2]}</span>
        <span class="go">Start a quote</span>
      </a>`).join("\n");
  const svc = SERVICES.map((s,i)=>`      <a class="svc" href="${L(root,'services/'+s[0]+'/')}">
        <h3><span class="n">${String(i+1).padStart(2,'0')}</span>${s[1]}</h3>
        <p>${s[3][0][1]}</p>
        <span class="more">Learn more</span>
      </a>`).join("\n");
  let h = head(root,"Printing in Collingwood, Ontario | The Print Shop (Collingwood) Ltd.","Collingwood print shop since 1980. Business cards, flyers, brochures, booklets, labels and forms, printed locally for southern Georgian Bay. Free quotes.",BASE+"/",[localbusiness(),crumb([["Home","/"]]),faqpage(HOME_FAQ)]);
  h += header(root);
  h += `
<main id="main">
<div class="hero">
  <div class="sheet">
    <span class="crop-b" aria-hidden="true"></span>
    <p class="kicker">COLLINGWOOD PRINT SHOP · SINCE 1980</p>
    <h1 class="display">Great printing, <em>done right</em> in Collingwood.</h1>
    <p class="lede">Brochures, business cards, flyers, booklets and more, priced fairly and ready when you need them. Bring us your file or your idea, and we'll take it from there.</p>
    <div class="cta">
      <a class="btn solid" href="${L(root,'printing/custom-printing/')}">Get an estimate</a>
      <a class="btn line" href="${L(root,'printing/')}">See what we print</a>
    </div>
  </div>
</div>
<div class="promise">
  <div class="wrap">
    <div class="grid">
      <div class="cell"><h3>A fair price</h3><p>No inflated quotes or surprise line items. Honest pricing on work that's built to last.</p></div>
      <div class="cell"><h3>Real service</h3><p>Talk to the people running the press. Every job is checked on press before it goes out the door.</p></div>
      <div class="cell"><h3>Local, start to finish</h3><p>Most jobs are printed and finished right here in Collingwood. For specialty work we use a network of trusted print partners, and you still deal with us from quote to pickup.</p></div>
    </div>
  </div>
</div>
<section id="products">
  <div class="wrap">
    <p class="eyebrow">WHAT WE PRINT</p>
    <h2 class="h-sec">Everything a growing business puts on paper.</h2>
    <p class="lead">From a single box of business cards to a full run of booklets, we've got it covered. Pick a product to start a quote.</p>
    <div class="prod-list">
${rows}
    </div>
    <p style="margin-top:28px"><a class="btn ghost" href="${L(root,'printing/')}">View all products</a></p>
  </div>
</section>
<section class="services" id="services">
  <div class="wrap">
    <p class="eyebrow">BEYOND THE PRESS</p>
    <h2 class="h-sec">The finishing that makes it look finished.</h2>
    <p class="lead">Printing is only half the job. We handle the steps that turn a stack of sheets into a proper piece.</p>
    <div class="svc-grid">
${svc}
    </div>
  </div>
</section>
<section id="how">
  <div class="wrap">
    <p class="eyebrow">HOW IT WORKS</p>
    <h2 class="h-sec">Four steps from file to finished.</h2>
    <div class="steps">
      <div class="step"><div class="num">1</div><h3>Check your file</h3><p>We print files exactly as supplied, so give yours a final read for spelling, dates and contact details.</p></div>
      <div class="step"><div class="num">2</div><h3>Send it to us</h3><p>Upload it on our <a href="${L(root,'send-a-file/')}" style="color:var(--red)">Send a file</a> page, email it, or drop by with it.</p></div>
      <div class="step"><div class="num">3</div><h3>We print it</h3><p>Your job goes on press and through finishing, and we check the print quality before it leaves. If anything looks off, we'll be in touch.</p></div>
      <div class="step"><div class="num">4</div><h3>Pick it up</h3><p>Collect it in Collingwood or arrange delivery. Reorders are quick once we have your file.</p></div>
    </div>
  </div>
</section>
<section class="areas-band" id="areas">
  <div class="wrap">
    <p class="eyebrow">AREAS WE SERVE</p>
    <h2 class="h-sec">Collingwood's print shop, and the towns around it.</h2>
    <p class="lead">Businesses across southern Georgian Bay order from us. Request a quote and send files online, then pick up in Collingwood.</p>
    <div class="area-links">
${TOWNS.map(t=>`      <a href="${L(root,"areas/"+t.slug+"/")}">Printing in ${t.name}</a>`).join("\n")}
    </div>
  </div>
</section>${faqHtml(HOME_FAQ)}
<section style="background:var(--paper-2);border-top:1px solid var(--rule)">
  <div class="wrap" style="text-align:center">
    <h2 class="h-sec" style="margin:0 auto">Ready to price your next job?</h2>
    <p class="lead" style="margin:18px auto 30px">Tell us what you need and we'll get you a fair quote fast.</p>
    <a class="btn" href="${L(root,'printing/custom-printing/')}" style="background:var(--red);border-color:var(--red)">Get an estimate</a>
    <a class="btn ghost" href="tel:${TEL}" style="margin-left:10px">Call ${PHONE}</a>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("index.html", h);
}

function buildProductsIndex(){
  const root="../";
  const rows = PRODUCTS.map(p=>`      <a class="prod" href="${L(root,'printing/'+p[0]+'/')}">
        <span class="name">${p[1]}</span>
        <span class="desc">${p[2]}</span>
        <span class="go">View &amp; quote</span>
      </a>`).join("\n");
  let h = head(root,"Printing Products in Collingwood | The Print Shop (Collingwood) Ltd.","Everything we print in Collingwood: business cards, brochures, flyers, postcards, booklets, labels and more.",BASE+"/printing/",[crumb([["Home","/"],["Products","/printing/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>Products</div>
    <h1>What we print.</h1>
    <p>A full-service print shop. Don't see exactly what you need? We print plenty more — just ask for a custom quote.</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="prod-list" style="margin-top:0">
${rows}
    </div>
    <div style="margin-top:34px;padding:26px 28px;background:var(--paper-2);border:1px solid var(--rule);display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap">
      <div><strong style="font-size:20px">Need something not listed?</strong><br><span style="color:var(--muted)">Banners, calendars, letterhead, pocket folders, table tents and more.</span></div>
      <a class="btn" href="${L(root,'printing/custom-printing/')}" style="background:var(--red);border-color:var(--red)">Request a custom quote</a>
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("printing/index.html", h);
}

function buildProduct(p){
  const [slug,name,lede,body,chips,opts]=p;
  const root="../../";
  const bodyHtml = body.map(([hh,pp])=>`      <h2>${hh}</h2>\n      <p>${pp}</p>`).join("\n");
  const chipsHtml = chips.map(c=>`        <li>${c}</li>`).join("\n");
  const optsHtml = opts.map(([lab,val])=>`        <li>${lab}<span>${val}</span></li>`).join("\n");
  const rail = PRODUCTS.filter(x=>x[0]!==slug).map(x=>`      <a href="${L(root,"printing/"+x[0]+"/")}">${x[1]}</a>`).join("\n");
  const quote = L(root,'printing/custom-printing/')+"?product="+slug;
  const u="/printing/"+slug+"/";
  const extra=[productSchema(name,`${name} printed in Collingwood. ${lede} Request a fair quote from The Print Shop.`,u),crumb([["Home","/"],["Products","/printing/"],[name,u]])];
  const faq=FAQ[slug]; if(faq) extra.push(faqpage(faq));
  let h = head(root,`${name} | Printing in Collingwood, ON | The Print Shop`,`${name} printed in Collingwood. ${lede} Request a fair quote from The Print Shop.`,BASE+u,extra);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span><a href="${L(root,'printing/')}">Products</a><span class="s">/</span>${name}</div>
    <h1>${name}</h1>
    <p>${lede}</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="detail">
      <div class="body">
${bodyHtml}
        <h2>Good for</h2>
        <ul class="chips">
${chipsHtml}
        </ul>
      </div>
      <aside class="side">
        <h3>Get a quote</h3>
        <p>Tell us your quantity, size and finish and we'll price it fairly — usually same day.</p>
        <a class="btn solid" href="${quote}">Request a quote</a>
        <a class="btn ghost" href="tel:${TEL}">Call ${PHONE}</a>
        <ul class="opts">
${optsHtml}
        </ul>
        <p style="font-size:13px;margin:14px 0 0">Options vary by job. We'll confirm the details on your estimate.</p>
      </aside>
    </div>
    <div class="rail" style="margin-top:56px;padding-top:34px">
      <h2>Other products</h2>
      <div class="row">
${rail}
      </div>
    </div>
  </div>
</section>${faq?faqHtml(faq):""}
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write(`printing/${slug}/index.html`, h);
}

function buildServicesIndex(){
  const root="../";
  const cells = SERVICES.map((s,i)=>`      <a class="svc" href="${L(root,'services/'+s[0]+'/')}">
        <h3><span class="n">${String(i+1).padStart(2,'0')}</span>${s[1]}</h3>
        <p>${s[3][0][1]}</p>
        <span class="more">Learn more</span>
      </a>`).join("\n");
  let h = head(root,"Printing Services in Collingwood | The Print Shop (Collingwood) Ltd.","A full-service printer in Collingwood: bindery and finishing, graphic design, booklet binding, printing and copying.",BASE+"/services/",[crumb([["Home","/"],["Services","/services/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>Services</div>
    <h1>A full-service printer.</h1>
    <p>The Print Shop is a full-service printer, which means we can do just about anything — from design through printing to the finishing that ties it all together.</p>
  </div>
</div>
<section class="services" style="padding-top:64px">
  <div class="wrap">
    <div class="svc-grid" style="margin-top:0">
${cells}
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("services/index.html", h);
}

function buildService(s){
  const [slug,name,lede,body,chips]=s;
  const root="../../";
  const bodyHtml = body.map(([hh,pp])=>`      <h2>${hh}</h2>\n      <p>${pp}</p>`).join("\n");
  const chipsHtml = chips.map(c=>`        <li>${c}</li>`).join("\n");
  const u="/services/"+slug+"/";
  const extra=[serviceSchema(name,lede,u),crumb([["Home","/"],["Services","/services/"],[name,u]])];
  const faq=FAQ[slug]; if(faq) extra.push(faqpage(faq));
  let h = head(root,`${name} in Collingwood, ON | The Print Shop`,`${name} at The Print Shop in Collingwood. ${lede}`,BASE+u,extra);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span><a href="${L(root,'services/')}">Services</a><span class="s">/</span>${name}</div>
    <h1>${name}</h1>
    <p>${lede}</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="detail">
      <div class="body">
${bodyHtml}
        <h2>What we handle</h2>
        <ul class="chips">
${chipsHtml}
        </ul>
      </div>
      <aside class="side">
        <h3>Talk it through</h3>
        <p>Not sure what your job needs? Tell us about it and we'll point you the right way.</p>
        <a class="btn solid" href="${L(root,'printing/custom-printing/')}">Get an estimate</a>
        <a class="btn ghost" href="tel:${TEL}">Call ${PHONE}</a>
      </aside>
    </div>
  </div>
</section>${faq?faqHtml(faq):""}
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write(`services/${slug}/index.html`, h);
}

function buildAbout(){
  const root="../../";
  let h = head(root,"About Our Collingwood Print Shop | The Print Shop (Collingwood) Ltd.","Printing in Collingwood since 1980, on the principle of good service at a fair price.",BASE+"/feature/about-us/",[crumb([["Home","/"],["About Us","/feature/about-us/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>About Us</div>
    <h1>Printing in Collingwood since 1980.</h1>
    <p>Good service at a fair price — the principle we've held to for more than four decades.</p>
  </div>
</div>
<section>
  <div class="wrap rich">
    <p>When you need printing for your business, organisation or institution, you want a printer who delivers quality work, competitive rates and fast turnaround. It's tempting to look only at price — but the cheapest quote isn't a bargain if the printing is substandard.</p>
    <p>Michael Donovan has owned and operated The Print Shop since 1980. In that time, the shop has built its reputation by understanding what customers actually need and providing the range of services to meet it — fair prices, without compromising on quality.</p>
    <blockquote>We're in the business of printing, but what we produce is bigger than ink and toner on paper. We print your ideas — and help tell your story.</blockquote>
    <h2>How we work</h2>
    <p>Most of the work happens right here in our shop: design, printing, and the bindery and finishing that turn a stack of sheets into a finished piece. For specialty jobs, we work with a network of trusted print partners. Either way, you deal with us from start to finish, and you're always talking to people who know your job.</p>
    <p>We measure our success by yours. If your printing helps your business do better, we've done our job.</p>
    <div class="sig">Michael P. Donovan
      <span>Owner and operator since 1980 · <a href="mailto:michael@theprintshops.ca" style="color:var(--red);text-decoration:none">michael@theprintshops.ca</a></span>
    </div>
    <p style="margin-top:36px"><a class="btn" href="${L(root,'printing/custom-printing/')}" style="background:var(--red);border-color:var(--red)">Get an estimate</a>
      <a class="btn ghost" href="${L(root,'contact-us/')}" style="margin-left:10px">Contact us</a></p>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("feature/about-us/index.html", h);
}


// ---------------------------------------------------------------- areas we serve
function buildAreasIndex(){
  const root="../";
  const cards = [["Collingwood","",`Our home. The shop is at 26 Ronell Crescent, open Monday to Friday, 8:00 am to 5:00 pm.`]].concat(TOWNS.map(t=>[t.name,"areas/"+t.slug+"/",`${t.drive.charAt(0).toUpperCase()+t.drive.slice(1)} from the shop. ${t.lede.split(",")[0].replace(/^Printing for /,"For ")}.`]));
  const rows = cards.map(([n,u,d])=>`      <a class="svc" href="${L(root,u)}">
        <h3>${n}</h3>
        <p>${d}</p>
        <span class="more">${u?"Printing in "+n:"Visit the shop"}</span>
      </a>`).join("\n");
  const u="/areas/";
  let h = head(root,"Areas We Serve | Printing Near Collingwood | The Print Shop","The Print Shop in Collingwood prints for businesses across southern Georgian Bay: The Blue Mountains, Wasaga Beach, Thornbury, Meaford, Stayner and Creemore.",BASE+u,[crumb([["Home","/"],["Areas we serve",u]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>Areas we serve</div>
    <h1>Printing for Collingwood and the towns around it</h1>
    <p>One local print shop for southern Georgian Bay. Request a quote and send your files online, then pick up in Collingwood or ask about delivery.</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="svc-grid">
${rows}
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("areas/index.html", h);
}

function buildTown(t){
  const root="../../";
  const u="/areas/"+t.slug+"/";
  const picks = t.picks.map(sl=>PRODUCTS.find(p=>p[0]===sl)).filter(Boolean);
  const pickHtml = picks.map(p=>`        <li><a href="${L(root,"printing/"+p[0]+"/")}">${p[1]}</a> — ${p[2]}</li>`).join("\n");
  const others = TOWNS.filter(x=>x.slug!==t.slug).map(x=>`      <a href="${L(root,"areas/"+x.slug+"/")}">${x.name}</a>`).join("\n");
  const desc = t.lede;
  const svc = {"@context":"https://schema.org","@type":"Service","name":`Printing services in ${t.name}`,"serviceType":"Commercial printing","description":desc,"url":BASE+u,"provider":{"@id":BASE+"/#business"},"areaServed":{"@type":"City","name":t.name}};
  let h = head(root,`Printing in ${t.name}, ON | The Print Shop (Collingwood) Ltd.`,desc,BASE+u,[svc,crumb([["Home","/"],["Areas we serve","/areas/"],[t.name,u]]),faqpage(t.faq)]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span><a href="${L(root,'areas/')}">Areas we serve</a><span class="s">/</span>${t.name}</div>
    <h1>Printing for ${t.name}</h1>
    <p>${t.lede}</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="detail">
      <div class="body">
      <h2>A local print shop, ${t.drive} away</h2>
      <p>${t.local}</p>
      <h2>What ${t.short} businesses print with us</h2>
      <ul class="area-picks">
${pickHtml}
      </ul>
      <p>That's a start. See <a href="${L(root,'printing/')}">everything we print</a> and our <a href="${L(root,'services/')}">bindery, finishing and design services</a>.</p>
      <h2>How ordering works from ${t.short}</h2>
      <p><b>1. Get a price.</b> <a href="${L(root,'printing/custom-printing/')}">Request a free estimate</a> or call ${PHONE}. We usually reply the same business day.</p>
      <p><b>2. Send your files.</b> Upload them on our <a href="${L(root,'send-a-file/')}">Send a file</a> page, up to 500 MB each. You'll get a confirmation email when they arrive.</p>
      <p><b>3. Pick it up.</b> Collect your order at 26 Ronell Crescent in Collingwood, Monday to Friday, 8:00 am to 5:00 pm, or ask about delivery.</p>
      </div>
      <aside class="side">
        <h3>Get a quote</h3>
        <p>Tell us what you need printed and we'll price it fairly, usually the same day.</p>
        <a class="btn solid" href="${L(root,'printing/custom-printing/')}">Request a quote</a>
        <a class="btn ghost" href="tel:${TEL}">Call ${PHONE}</a>
        <ul class="opts">
        <li>Shop<span>26 Ronell Cres, Collingwood</span></li>
        <li>Hours<span>Mon–Fri, 8 am – 5 pm</span></li>
        <li>From ${t.short}<span>${t.drive}</span></li>
        </ul>
      </aside>
    </div>
    <div class="rail" style="margin-top:56px;padding-top:34px">
      <h2>Other areas we serve</h2>
      <div class="row">
      <a href="${L(root,'')}">Collingwood</a>
${others}
      </div>
    </div>
  </div>
</section>${faqHtml(t.faq)}
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write(`areas/${t.slug}/index.html`, h);
}

// ---------------------------------------------------------------- legal
// Plain-language terms and privacy notice. Owner to review before launch.
const LEGAL_UPDATED = "November 2026";
const PRIVACY_UPDATED = "December 2026";
const LEGAL = {
  terms: {
    title: "Terms & Conditions",
    desc: "The terms that apply to estimates, artwork, orders and use of the website for The Print Shop (Collingwood) Ltd.",
    h1: "Terms &amp; Conditions",
    lede: "How estimates, artwork and orders work at The Print Shop.",
    body: `
    <p>These terms apply to estimates, orders and use of this website. By placing an order, you agree to them. If anything here conflicts with a written quote or agreement for your job, the written quote or agreement applies.</p>
    <h2>Estimates</h2>
    <p>Estimates are based on the details you give us: quantity, size, stock, colours, finishing and artwork condition. If the job changes, or the files need more work than expected, the price may change. We'll tell you before we go ahead. Estimates are valid for 30 days unless the quote says otherwise, since paper prices change.</p>
    <p>The instant prices shown on this website are starting points for planning only. They are not a binding quote until we confirm them with you.</p>
    <h2>Your artwork</h2>
    <p>We print your files exactly as supplied. Please check them carefully before you send them: spelling, phone numbers, dates, layout and colours. You're responsible for the content and accuracy of your artwork. We check every job for print quality, and if we happen to notice a problem with a file we'll let you know, but we don't proofread artwork. Reprints to fix errors in supplied files may cost extra.</p>
    <p>Colour on screen and on a home printer won't match printed colour exactly. Small variations between your screen and the finished run, and between separate print runs, are normal in printing.</p>
    <h2>Your content</h2>
    <p>You confirm that you own or have permission to use everything you send us, including logos, photos, text and fonts. We may decline any job we consider unlawful or inappropriate.</p>
    <h2>Quantities</h2>
    <p>Printing and finishing involve setup sheets and some waste, so delivered quantities can vary slightly from the quantity ordered. If an exact count matters for your job, tell us when you order.</p>
    <h2>Turnaround, pickup and delivery</h2>
    <p>Turnaround times are estimates and start once we have your print-ready files and any required deposit. Rush work is available on request. Finished work can be picked up at 26 Ronell Crescent, Collingwood, or delivered by arrangement.</p>
    <h2>Payment</h2>
    <p>Payment terms are set out on your quote or invoice. We may ask for a deposit on large or custom orders before production starts.</p>
    <h2>Problems with an order</h2>
    <p>Please check your order when you receive it and contact us within 7 days if something isn't right. If the error is ours, we'll reprint or credit the affected items. Our responsibility is limited to the price of the order in question.</p>
    <h2>This website</h2>
    <p>We work to keep the information on this site accurate, but products, prices and hours can change. Content on this site belongs to The Print Shop (Collingwood) Ltd. unless noted otherwise.</p>
    <h2>Governing law</h2>
    <p>These terms are governed by the laws of the Province of Ontario and the federal laws of Canada that apply there.</p>`
  },
  privacy: {
    title: "Privacy Policy",
    desc: "How The Print Shop (Collingwood) Ltd. collects, uses and protects personal information, including quote requests sent through the website.",
    h1: "Privacy Policy",
    lede: "What we collect, why, and what we do with it.",
    body: `
    <p>The Print Shop (Collingwood) Ltd. respects your privacy and handles personal information in line with Canada's <em>Personal Information Protection and Electronic Documents Act</em> (PIPEDA).</p>
    <h2>What we collect</h2>
    <p>When you request an estimate or contact us, we collect what you give us: your name, company, email address, phone number and the details of your job. If you send artwork or files, we keep those too, so we can produce your order.</p>
    <p>We don't use advertising trackers on this website, and we don't sell or rent personal information.</p>
    <h2>How we use it</h2>
    <p>We use your information to prepare estimates, produce and deliver your order, invoice you, and answer your questions. We may contact you about your job. We won't add you to a marketing list unless you ask to be on it.</p>
    <h2>Quote requests from this website</h2>
    <p>The estimate forms on this site send your request to our shop by email. Our website is hosted by Vercel, and our email is provided by Microsoft. These providers process data on our behalf and may store it outside Canada, including in the United States, where it can be subject to local laws.</p>
    <h2>Files you send us</h2>
    <p>Files you upload on our Send a file page are stored privately with Vercel, in Canada, and only our shop can open them. We get an email with a download link, and the files are deleted automatically after 60 days. If we need your artwork for reprints, we keep our own copy.</p>
    <h2>Cookies and browser storage</h2>
    <p>This site doesn't set advertising cookies. To avoid showing you the estimate pop-up again and again, your browser stores a single setting (<code>tps_quote_seen</code>) that records when you last saw it. It contains no personal information and you can clear it at any time in your browser settings.</p>
    <p>Your browser also keeps a note of how you found us, such as a Google search, an ad or a link in one of our emails, for up to 90 days. If you send us an estimate request, that note is included with it so we know which of our advertising works. We don't use it to follow you on other websites. Fonts are loaded from Google Fonts, which receives your IP address when the page loads.</p>
    <h2>Website analytics</h2>
    <p>We use Google Analytics to see how many people visit this site, which pages they open, how they found us and when an estimate request is sent. It sets first-party cookies and gives Google details such as your browser, device type and approximate location. We don't send it your name, contact details or files, and we don't use it for advertising. Google may process this data outside Canada. You can block it with <a href="https://tools.google.com/dlpage/gaoptout">Google's opt-out add-on</a>.</p>
    <h2>How long we keep it</h2>
    <p>We keep job and customer records for as long as we need them to serve you and to meet tax and accounting requirements. Artwork may be kept so we can reprint your job; ask us any time if you want it deleted.</p>
    <h2>Your choices</h2>
    <p>You can ask to see the personal information we hold about you, correct it, or have us delete it where we're not required to keep it. Contact us at <a href="mailto:${EMAIL}">${EMAIL}</a> or <a href="tel:${TEL}">${PHONE}</a>.</p>
    <p>If you're not satisfied with our response, you can contact the Office of the Privacy Commissioner of Canada at <a href="https://www.priv.gc.ca/">priv.gc.ca</a>.</p>
    <h2>Changes</h2>
    <p>We may update this policy from time to time. The date below shows when it was last changed.</p>`
  }
};
function buildLegal(slug){
  const p = LEGAL[slug], root = "../";
  let h = head(root, `${p.title} — The Print Shop (Collingwood) Ltd.`, p.desc, BASE+"/"+slug+"/", [crumb([["Home","/"],[p.title,"/"+slug+"/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>${p.h1}</div>
    <h1>${p.h1}</h1>
    <p>${p.lede}</p>
  </div>
</div>
<section>
  <div class="wrap rich">${p.body}
    <p style="margin-top:36px;color:var(--muted,#666);font-size:.9em">Last updated ${slug==="privacy"?PRIVACY_UPDATED:LEGAL_UPDATED}. Questions: <a href="mailto:${EMAIL}">${EMAIL}</a> · ${PHONE}</p>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write(slug+"/index.html", h);
}

// ---------------------------------------------------------------- 404
function build404(){
  // Served by Vercel at any path, so links are absolute from the site root.
  const root = "/";
  let h = head(root, "Page not found — The Print Shop (Collingwood) Ltd.", "This page has moved or no longer exists.", BASE+"/", []);
  h = h.replace('<meta name="robots" content="index,follow,max-image-preview:large">','<meta name="robots" content="noindex">');
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <h1>That page has moved.</h1>
    <p>We've rebuilt our website, so some old links no longer work. Everything you need is still here.</p>
    <p style="margin-top:24px"><a class="btn" href="/printing/" style="background:var(--red);border-color:var(--red)">See all products</a>
      <a class="btn ghost" href="/printing/custom-printing/" style="margin-left:10px;color:var(--paper);border-color:var(--paper)">Get an estimate</a></p>
  </div>
</div>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("404.html", h);
}

function buildContact(){
  const root="../";
  const mapq="26+Ronell+Crescent+Collingwood+Ontario+L9Y+4J7";
  let h = head(root,"Contact Our Collingwood Print Shop | The Print Shop (Collingwood) Ltd.","Visit or call The Print Shop at 26 Ronell Crescent, Collingwood, Ontario. Phone 705 445 2880.",BASE+"/contact-us/",[crumb([["Home","/"],["Contact","/contact-us/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>Contact</div>
    <h1>Come by, call, or send us a file.</h1>
    <p>We're on Ronell Crescent in Collingwood, open weekdays. However you reach us, you'll talk to someone who can help.</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="cols">
      <div>
        <dl class="info">
          <dt class="first">CALL US</dt>
          <dd><a href="tel:${TEL}">${PHONE}</a></dd>
          <dt>EMAIL</dt>
          <dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd>
          <dt>VISIT</dt>
          <dd>26 Ronell Crescent<br>Collingwood, Ontario&nbsp; L9Y 4J7</dd>
          <dt>HOURS</dt>
          <dd>Monday to Friday<br>8:00&nbsp;am – 5:00&nbsp;pm</dd>${HOLIDAY?`
          <dd class="holiday-dd" data-until="${HOLIDAY.until}"><b>Holiday hours:</b> ${HOLIDAY.text}</dd>${EXPIRE_JS}`:""}
        </dl>
        <div class="map">
          <iframe title="Map to The Print Shop, 26 Ronell Crescent, Collingwood"
            src="https://www.google.com/maps?q=${mapq}&output=embed" loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
      </div>
      <div class="quote-form">
        <h2>Get a free estimate</h2>
        <p class="note">Tell us what you need printed and we'll get back to you with a fair quote.</p>
        <a class="btn solid" href="${L(root,'printing/custom-printing/')}" style="display:block;text-align:center">Start an estimate request</a>
        <p style="margin:22px 0 0;font-size:15px;color:var(--muted)">Prefer to send artwork? Email your file to <a href="mailto:${EMAIL}" style="color:var(--red)">${EMAIL}</a> and we'll confirm it's print-ready.</p>
      </div>
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS + "\n</body></html>";
  write("contact-us/index.html", h);
}

function buildQuote(){
  const root="../../";
  const opts = PRODUCTS.map(p=>`<option value="${p[1]}">${p[1]}</option>`).join("");
  let h = head(root,"Printing Quote in Collingwood | The Print Shop (Collingwood) Ltd.","Request a free printing estimate from The Print Shop in Collingwood. Tell us your product, quantity and finish.",BASE+"/printing/custom-printing/",[crumb([["Home","/"],["Products","/printing/"],["Request a quote","/printing/custom-printing/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span><a href="${L(root,'printing/')}">Products</a><span class="s">/</span>Request a quote</div>
    <h1>Request a free estimate.</h1>
    <p>The more you can tell us, the faster and more accurate your quote. Don't have every detail? Send what you have and we'll fill in the gaps.</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="cols">
      <form class="quote-form" id="quoteForm" novalidate>
        <div class="hp" aria-hidden="true"><label>Leave this empty<input id="q_website" type="text" tabindex="-1" autocomplete="off"></label></div>
        <h2>Your print job</h2>
        <p class="note">Fields marked <span style="color:var(--red)">*</span> are required.</p>
        <div class="two">
          <div class="field"><label for="name">Name <span class="req">*</span></label><input id="name" name="name" type="text" autocomplete="name" required></div>
          <div class="field"><label for="company">Company</label><input id="company" name="company" type="text" autocomplete="organization"></div>
        </div>
        <div class="two">
          <div class="field"><label for="email">Email <span class="req">*</span></label><input id="email" name="email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="phone">Phone <span class="req">*</span></label><input id="phone" name="phone" type="tel" autocomplete="tel" required></div>
        </div>
        <div class="two">
          <div class="field"><label for="product">Product</label><select id="product" name="product"><option value="">Select a product…</option>${opts}<option value="Other / custom">Other / custom</option></select></div>
          <div class="field"><label for="qty">Quantity</label><input id="qty" name="qty" type="text" placeholder="e.g. 500"></div>
        </div>
        <div class="field"><label for="size">Size or finish</label><input id="size" name="size" type="text" placeholder="e.g. 8.5×11, double-sided, gloss"></div>
        <div class="field"><label for="details">Job details <span class="req">*</span></label><textarea id="details" name="details" placeholder="Tell us about the job — deadline, stock, colours, and anything else that helps." required></textarea></div>
        <div class="field"><span class="sf-label">Artwork <span style="font-weight:400;color:var(--muted)">(optional)</span></span><div id="qFiles"></div></div>
        <p class="sf-check">We print files exactly as supplied, so please check spelling, dates and contact details before you send.</p>
        <button class="btn solid" type="submit">Request my estimate</button>
        <div class="form-msg" id="formMsg"></div>
      </form>
      <aside class="aside-quote">
        <h3>What to include</h3>
        <ul>
          <li><b>1</b><span>The product and roughly how many you need.</span></li>
          <li><b>2</b><span>Size, sides (single or double), and any coating or finish.</span></li>
          <li><b>3</b><span>Your deadline, so we can plan the press schedule.</span></li>
          <li><b>4</b><span>Whether you have print-ready artwork or need design help.</span></li>
        </ul>
        <p style="margin-top:22px;color:var(--muted);font-size:16px">Rather talk it through?</p>
        <a class="btn" href="tel:${TEL}" style="background:var(--red);border-color:var(--red);display:inline-block;margin-top:6px">Call ${PHONE}</a>
      </aside>
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL;
  h += `
<script>
(function(){
  var btn=document.querySelector('.navtoggle');
  var menu=document.getElementById('menu');
  if(btn&&menu){btn.addEventListener('click',function(){var o=menu.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});}
  var params=new URLSearchParams(window.location.search);
  var slug=params.get('product');
  var names=${JSON.stringify(Object.fromEntries(PRODUCTS.map(p=>[p[0],p[1]])))};
  if(slug&&names[slug]){
    var sel=document.getElementById('product');
    for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===names[slug]){sel.selectedIndex=i;break;}}
  }
  var form=document.getElementById('quoteForm');
  var msg=document.getElementById('formMsg');
  var qUp=null;
  function upq(){ if(!qUp&&window.TPSUpload)qUp=window.TPSUpload.mount(document.getElementById('qFiles'),{}); return qUp; }
  document.addEventListener('DOMContentLoaded',upq);
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var required=['name','email','phone','details'];
    for(var i=0;i<required.length;i++){
      var el=document.getElementById(required[i]);
      if(!el.value.trim()){el.focus();msg.textContent='Please fill in the required fields so we can reach you.';msg.classList.add('show');return;}
    }
    if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(document.getElementById('email').value.trim())){document.getElementById('email').focus();msg.textContent='Please enter a valid email address so we can reply.';msg.classList.add('show');return;}
    var v=function(id){return document.getElementById(id).value;};
    var btn=form.querySelector('button[type=submit]');
    var u=upq(), sent={sid:'',ok:[],failed:[]};
    if(u&&u.busy())return;
    function filesNote(){
      var t=sent.ok.length?' '+sent.ok.length+' file'+(sent.ok.length>1?'s':'')+' attached.':'';
      if(sent.failed.length)t+=' '+sent.failed.length+' file'+(sent.failed.length>1?'s':'')+' didn\\'t upload. Please send '+(sent.failed.length>1?'them':'it')+' on our <a href="/send-a-file/" style="color:var(--red)">Send a file</a> page.';
      return t;
    }
    function done(j){
      form.reset(); if(u)u.reset();
      msg.innerHTML='Thanks — we have your request and will reply with a price, usually the same business day.'+filesNote()+(j&&j.confirmed?' A confirmation email listing your files is on its way.':'')+' Questions? Call '+
        '<a href="tel:${TEL}" style="color:var(--red)">${PHONE}</a>.';
      msg.classList.add('show');
    }
    var attr=window.tpsAttribution?window.tpsAttribution():{};
    if(window.tpsLead)window.tpsLead('Quote page',v('product'));
    function fallback(){
      var body='Estimate request from the website:%0D%0A%0D%0A'
        +'Name: '+encodeURIComponent(v('name'))+'%0D%0A'
        +'Company: '+encodeURIComponent(v('company'))+'%0D%0A'
        +'Email: '+encodeURIComponent(v('email'))+'%0D%0A'
        +'Phone: '+encodeURIComponent(v('phone'))+'%0D%0A'
        +'Product: '+encodeURIComponent(v('product'))+'%0D%0A'
        +'Quantity: '+encodeURIComponent(v('qty'))+'%0D%0A'
        +'Size/finish: '+encodeURIComponent(v('size'))+'%0D%0A%0D%0A'
        +'Details:%0D%0A'+encodeURIComponent(v('details'))
        +(sent.ok.length?'%0D%0A%0D%0AFiles uploaded on the website: '+encodeURIComponent(sent.ok.map(function(f){return f.name;}).join(', ')):'')
        +(window.tpsSourceLine?'%0D%0A%0D%0A'+encodeURIComponent(window.tpsSourceLine(attr)):'');
      msg.innerHTML='Thanks — your email app will open with the request ready to send. Prefer to call? '+
        '<a href="tel:${TEL}" style="color:var(--red)">${PHONE}</a>.';
      msg.classList.add('show');
      window.location.href='mailto:${EMAIL}?subject=Estimate%20request&body='+body;
    }
    btn.disabled=true;msg.classList.add('show');
    msg.textContent=(u&&u.count())?'Uploading your files… please keep this page open.':'Sending…';
    ((u&&u.count())?u.upload({name:v('name').trim(),email:v('email').trim()}):Promise.resolve(null)).then(function(r){
      if(r)sent=r; msg.textContent='Sending…';
      return fetch('/api/quote/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        source:'Quote page',name:v('name'),company:v('company'),email:v('email'),phone:v('phone'),
        product:v('product'),qty:v('qty'),size:v('size'),details:v('details'),website:v('q_website'),attribution:attr,sid:sent.sid,files:sent.ok
      })}).then(function(r){return r.json().catch(function(){return {};});})
        .then(function(j){if(j&&j.ok)done(j);else fallback();});
    }).catch(fallback)
      .then(function(){btn.disabled=false;});
  });
})();
</script>`;
  h += "\n</body></html>";
  write("printing/custom-printing/index.html", h);
}

// ---------------------------------------------------------------- send a file
// Customer file upload. Files go straight from the browser to the private Blob store
// (api/upload issues the tokens); api/upload-notify then emails info@ with download links.
function buildSendFile(){
  const root="../";
  let h = head(root,"Send Us Your Files — The Print Shop (Collingwood) Ltd.","Upload your print-ready artwork to The Print Shop in Collingwood. PDF, AI, EPS, InDesign, images and more, up to 500 MB per file.",BASE+"/send-a-file/",[crumb([["Home","/"],["Send a file","/send-a-file/"]])]);
  h += header(root);
  h += `
<main id="main">
<div class="page-hero">
  <div class="wrap">
    <div class="crumbs"><a href="${L(root,'')}">Home</a><span class="s">/</span>Send a file</div>
    <h1>Send us your files.</h1>
    <p>Upload your artwork straight to the shop. We'll get it right away and be in touch if we have any questions.</p>
  </div>
</div>
<section>
  <div class="wrap">
    <div class="cols">
      <div class="sf-done" id="sfDone" tabindex="-1" role="status" aria-live="polite" hidden></div>
      <form class="quote-form" id="sfForm" novalidate>
        <div class="hp" aria-hidden="true"><label>Leave this empty<input id="sf_website" type="text" tabindex="-1" autocomplete="off"></label></div>
        <h2>Your files</h2>
        <p class="note">Fields marked <span style="color:var(--red)">*</span> are required.</p>
        <div class="two">
          <div class="field"><label for="sf_name">Name <span class="req">*</span></label><input id="sf_name" type="text" autocomplete="name" required></div>
          <div class="field"><label for="sf_company">Company</label><input id="sf_company" type="text" autocomplete="organization"></div>
        </div>
        <div class="two">
          <div class="field"><label for="sf_email">Email <span class="req">*</span></label><input id="sf_email" type="email" autocomplete="email" required></div>
          <div class="field"><label for="sf_phone">Phone <span class="req">*</span></label><input id="sf_phone" type="tel" autocomplete="tel" required></div>
        </div>
        <div class="field"><label for="sf_job">What are the files for?</label><input id="sf_job" type="text" placeholder="e.g. 500 spring flyers, or your order or quote number"></div>
        <div class="field">
          <span class="sf-label">Files <span class="req">*</span></span>
          <div id="sfFiles"></div>
        </div>
        <div class="field"><label for="sf_notes">Notes</label><textarea id="sf_notes" placeholder="Anything we should know: quantities, deadline, which file is which."></textarea></div>
        <p class="sf-check">We print files exactly as supplied, so please check spelling, dates and contact details before you send.</p>
        <button class="btn solid" type="submit" id="sfSubmit">Send my files</button>
        <div class="form-msg" id="sfMsg"></div>
      </form>
      <aside class="aside-quote">
        <h3>Getting your file print-ready</h3>
        <ul>
          <li><b>1</b><span>A PDF at full size works best. If your design runs to the edge, add 1/8" (3 mm) bleed.</span></li>
          <li><b>2</b><span>Embed or outline your fonts, and use images at 300 dpi.</span></li>
          <li><b>3</b><span>Sending an InDesign or Illustrator file? Package it as a ZIP with its fonts and images.</span></li>
          <li><b>4</b><span>Give it one last read. We print exactly what you send.</span></li>
        </ul>
        <p style="margin-top:22px;color:var(--muted);font-size:16px">Small file? You can also email it to <a href="mailto:${EMAIL}" style="color:var(--red)">${EMAIL}</a>. Questions?</p>
        <a class="btn" href="tel:${TEL}" style="background:var(--red);border-color:var(--red);display:inline-block;margin-top:6px">Call ${PHONE}</a>
      </aside>
    </div>
  </div>
</section>
</main>`;
  h += footer(root) + MODAL + NAVJS;
  h += `
<script>
(function(){
  var form=document.getElementById('sfForm'), msg=document.getElementById('sfMsg'), btn=document.getElementById('sfSubmit'), w=null;
  function widget(){ if(!w&&window.TPSUpload)w=window.TPSUpload.mount(document.getElementById('sfFiles'),{}); return w; }
  document.addEventListener('DOMContentLoaded',widget);
  function v(id){return document.getElementById('sf_'+id).value.trim();}
  function say(html){msg.innerHTML=html;msg.classList.add('show');}
  var CALL='<a href="tel:${TEL}" style="color:var(--red)">${PHONE}</a>', MAIL='<a href="mailto:${EMAIL}" style="color:var(--red)">${EMAIL}</a>';
  function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function size(n){if(!n)return '';if(n>=1073741824)return (n/1073741824).toFixed(2)+' GB';if(n>=1048576)return (n/1048576).toFixed(1)+' MB';return Math.max(1,Math.round(n/1024))+' KB';}
  var done=document.getElementById('sfDone');
  // Clear confirmation in place of the form, listing the files the shop's storage confirmed.
  function showDone(j, r, email){
    var list=(j.files&&j.files.length?j.files:r.ok).map(function(f){return '<li><span class="nm">'+esc(f.name)+'</span><span class="sz">'+esc(size(f.size))+'</span></li>';}).join('');
    var n=(j.files||r.ok).length, when=new Date().toLocaleString('en-CA',{dateStyle:'medium',timeStyle:'short'});
    done.innerHTML='<p class="sf-done-kick">'+(n>1?'FILES RECEIVED':'FILE RECEIVED')+'</p>'
      +'<h2>Thanks, your file'+(n>1?'s have':' has')+' arrived.</h2>'
      +'<p class="sf-done-meta">Received '+esc(when)+(j.ref?' &nbsp;·&nbsp; Reference <b>'+esc(j.ref)+'</b>':'')+'</p>'
      +'<ul class="sf-done-list">'+list+'</ul>'
      +(j.confirmed?'<p>A confirmation email is on its way to <b>'+esc(email)+'</b>.</p>':'<p>Keep this page or note your reference. We couldn\\'t send a confirmation email this time.</p>')
      +'<p>We print files as supplied and check every job on press. If anything needs a closer look, we\\'ll be in touch. Questions? Call '+CALL+'.</p>'
      +'<button type="button" class="btn ghost" id="sfAgain">Send more files</button>';
    done.hidden=false;
    if(!r.failed.length){form.hidden=true;msg.classList.remove('show');}
    document.getElementById('sfAgain').addEventListener('click',function(){
      done.hidden=true;form.hidden=false;var w2=widget();if(w2)w2.reset();
      ['job','notes'].forEach(function(k){document.getElementById('sf_'+k).value='';});
      msg.classList.remove('show');document.getElementById('sf_job').focus();
    });
    done.focus();done.scrollIntoView({behavior:'smooth',block:'start'});
  }
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var u=widget(); if(!u||u.busy())return;
    var req=['name','email','phone'];
    for(var i=0;i<req.length;i++){if(!v(req[i])){document.getElementById('sf_'+req[i]).focus();say('Please fill in your name, email and phone so we know who the files are from.');return;}}
    if(!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(v('email'))){document.getElementById('sf_email').focus();say('Please enter a valid email address.');return;}
    if(!u.count()){say('Please add at least one file.');return;}
    btn.disabled=true;form.classList.add('busy');
    say('Uploading… please keep this page open until it finishes.');
    u.upload({name:v('name'),email:v('email')}).then(function(r){
      if(!r.ok.length){say('Your files didn\\'t upload. Please try again, email them to '+MAIL+', or call '+CALL+'.');return;}
      if(window.tpsLead)window.tpsLead('Send a file','');
      return fetch('/api/upload-notify/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        sid:r.sid,name:v('name'),company:v('company'),email:v('email'),phone:v('phone'),job:v('job'),notes:v('notes'),website:v('website'),
        files:r.ok,attribution:window.tpsAttribution?window.tpsAttribution():{}
      })}).then(function(res){return res.json().catch(function(){return {};});}).then(function(j){
        if(j&&j.ok){
          showDone(j, r, v('email'));
          if(r.failed.length){u.keepFailed();say(r.failed.length+' file'+(r.failed.length>1?'s':'')+' didn\\'t upload. You can try '+(r.failed.length>1?'them':'it')+' again here.');}
        } else say('Your files uploaded, but we couldn\\'t notify the shop. Please call '+CALL+' or email '+MAIL+' so we know to look for them.');
      });
    }).catch(function(){say('Your files may not have been sent. Please call '+CALL+' or email '+MAIL+' so we know to look for them.');})
      .then(function(){btn.disabled=false;form.classList.remove('busy');});
  });
})();
</script>`;
  h += "\n</body></html>";
  write("send-a-file/index.html", h);
}

// ---------------------------------------------------------------- aux
function aux(){
  const pages=["index.html","printing/index.html","services/index.html","feature/about-us/index.html","contact-us/index.html","printing/custom-printing/index.html","send-a-file/index.html","terms/index.html","privacy/index.html"]
    .concat(PRODUCTS.map(p=>`printing/${p[0]}/index.html`))
    .concat(SERVICES.map(s=>`services/${s[0]}/index.html`))
    .concat(["areas/index.html"]).concat(TOWNS.map(t=>`areas/${t.slug}/index.html`));
  const locs=[...new Set(pages.map(p=>BASE+urlFor(p)))].sort();
  let sm=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  for(const u of locs){ const pr = u===BASE+"/"?"1.0":((u.includes("/printing/")||u.includes("/services/")||u.includes("/areas/"))?"0.8":"0.6"); sm.push(`  <url><loc>${u}</loc><changefreq>monthly</changefreq><priority>${pr}</priority></url>`); }
  sm.push("</urlset>");
  write("sitemap.xml", sm.join("\n"));
  write("robots.txt", `User-agent: *\nAllow: /\n\n# Answer engines welcome\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
  write("llms.txt", `# The Print Shop (Collingwood) Ltd.\n\n> Commercial printer and print shop in Collingwood, Ontario, serving southern Georgian Bay since 1980. Good service at a fair price.\n\n## About\nThe Print Shop (Collingwood) Ltd. is a full-service printer in Collingwood, Ontario. Family-run reputation since 1980. Most design, printing, bindery and finishing is done in the shop, with a network of trusted print partners for specialty jobs. Customers deal with one local shop from quote to pickup.\n\n## Contact\n- Phone: 705 445 2880\n- Address: 26 Ronell Crescent, Collingwood, Ontario L9Y 4J7, Canada\n- Hours: Monday to Friday, 8:00 am – 5:00 pm\n${HOLIDAY?"- Holiday hours: "+HOLIDAY.text.replace(/&nbsp;/g," ")+"\n":""}- Request a free estimate: ${BASE}/printing/custom-printing/\n- Send print files (up to 500 MB each): ${BASE}/send-a-file/\n\n## Areas served\n${AREAS.join(", ")}. Area pages: ${BASE}/areas/\n\n## Products\nBusiness cards, brochures, flyers, postcards, booklets, sell sheets, rack cards, door hangers, newsletters, envelopes, labels, carbonless (NCR) forms, and more. Full list: ${BASE}/printing/\n\n## Services\nBindery & finishing, graphic design, booklet binding, printing & copying. Full list: ${BASE}/services/\n\n## Why choose a local printer\nUnlike online printers shipped from away, The Print Shop offers real people who look after your job, local pickup with no shipping wait, in-house design help, and more than 45 years of local experience.\n`);
}

// ---------------------------------------------------------------- run
fs.rmSync(OUT, {recursive:true, force:true});
fs.mkdirSync(OUT, {recursive:true});
fs.mkdirSync(path.join(OUT,"assets"), {recursive:true});
fs.writeFileSync(path.join(OUT,"assets","style.css"), fs.readFileSync(path.join(__dirname,"style.css")));
// site icons (favicon, apple-touch-icon, manifest) are served from the site root
const ICONS = path.join(__dirname,"icons");
if (fs.existsSync(ICONS)) for (const f of fs.readdirSync(ICONS)) fs.copyFileSync(path.join(ICONS,f), path.join(OUT,f));
// browser upload library for the Send a file page (bundled from src/ with npm run bundle-upload)
fs.copyFileSync(path.join(__dirname,"vendor","blob-client.js"), path.join(OUT,"assets","blob-client.js"));
fs.copyFileSync(path.join(__dirname,"src","upload-widget.js"), path.join(OUT,"assets","upload-widget.js"));
fs.copyFileSync(path.join(__dirname,"src","reviews.js"), path.join(OUT,"assets","reviews.js"));
// brand logos (SVG, converted from the shop's EPS files)
const BRAND = path.join(__dirname,"brand");
if (fs.existsSync(BRAND)) { fs.mkdirSync(path.join(OUT,"brand"),{recursive:true}); for (const f of fs.readdirSync(BRAND)) fs.copyFileSync(path.join(BRAND,f), path.join(OUT,"brand",f)); }
buildHome();
buildProductsIndex();
PRODUCTS.forEach(buildProduct);
buildServicesIndex();
SERVICES.forEach(buildService);
buildAbout();
buildContact();
buildQuote();
buildSendFile();
buildAreasIndex();
TOWNS.forEach(buildTown);
buildLegal("terms");
buildLegal("privacy");
build404();
aux();
let count=0;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const fp=path.join(d,e.name);if(e.isDirectory())w(fp);else if(e.name.endsWith(".html"))count++;}})(OUT);
console.log("Built "+count+" HTML pages to "+OUT);
