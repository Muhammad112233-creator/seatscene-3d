import { jsPDF } from "jspdf";
import type { Booking } from "../types";
import { qrMatrix } from "./qrService";

function drawQr(doc: jsPDF, text: string, x: number, y: number, box: number) {
  const m = qrMatrix(text, 25);
  const cell = box / 25;
  doc.setFillColor(255, 255, 255);
  doc.rect(x - 2, y - 2, box + 4, box + 4, "F");
  doc.setFillColor(23, 23, 23);
  for (let row = 0; row < 25; row++) {
    for (let col = 0; col < 25; col++) {
      if (m[row][col])
        doc.rect(x + col * cell, y + row * cell, cell + 0.05, cell + 0.05, "F");
    }
  }
}

function demoStamp(doc: jsPDF, w: number) {
  doc.setFillColor(220, 38, 38);
  doc.roundedRect(w - 42, 6, 34, 9, 1.5, 1.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("DEMO", w - 25, 12.2, { align: "center" });
}

export function downloadCinemaTicketPdf(booking: Booking) {
  if (!booking.cinema) return;
  const d = booking.cinema;
  const doc = new jsPDF({ unit: "mm", format: [140, 200] });
  const w = 140;

  // Header
  doc.setFillColor(23, 23, 23);
  doc.rect(0, 0, w, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("SeatScene", 10, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(160, 160, 160);
  doc.text("Demo cinema ticket", 10, 22);
  demoStamp(doc, w);

  doc.setTextColor(23, 23, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(d.movieTitle, 10, 46);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(`${d.cinemaName} · ${d.hallName}`, 10, 53);
  doc.text(`${d.date}  ·  ${d.time}`, 10, 59);

  // Seats table
  doc.setDrawColor(220, 220, 220);
  let y = 70;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(23, 23, 23);
  doc.text("SEAT", 10, y);
  doc.text("CATEGORY", 45, y);
  doc.text("PRICE", 120, y, { align: "right" });
  y += 2;
  doc.line(10, y, 130, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  for (const s of d.seats) {
    doc.setTextColor(23, 23, 23);
    doc.text(s.id, 10, y);
    doc.setTextColor(110, 110, 110);
    doc.text(s.category, 45, y);
    doc.setTextColor(23, 23, 23);
    doc.text(`Rs ${s.price.toLocaleString("en-US")}`, 120, y, {
      align: "right",
    });
    y += 6;
  }
  doc.line(10, y - 3, 130, y - 3);
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL", 10, y);
  doc.text(`Rs ${d.total.toLocaleString("en-US")}`, 120, y, { align: "right" });

  // Reference + QR
  doc.setFillColor(245, 245, 244);
  doc.roundedRect(10, y + 6, 120, 34, 3, 3, "F");
  doc.setTextColor(23, 23, 23);
  doc.setFontSize(10);
  doc.text(`Booking reference: ${booking.ref}`, 15, y + 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("Demo reservation — not a real ticket.", 15, y + 23);
  doc.text("Seat availability is simulated locally.", 15, y + 28);
  drawQr(doc, booking.ref + booking.type, 100, y + 8, 26);

  doc.save(`${booking.ref}-ticket.pdf`);
}

export function downloadBoardingPassPdf(booking: Booking) {
  if (!booking.flight) return;
  const f = booking.flight;
  const doc = new jsPDF({ unit: "mm", format: [210, 90] });
  const w = 210;

  doc.setFillColor(23, 23, 23);
  doc.rect(0, 0, w, 20, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("SeatScene — Boarding Pass", 8, 13);
  demoStamp(doc, w);

  doc.setTextColor(23, 23, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(f.passengerName, 8, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("PASSENGER", 8, 35);

  const col2 = 70;
  const col3 = 118;
  doc.setTextColor(23, 23, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(f.from, col2, 30);
  doc.text(f.to, col3 + 16, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("FROM", col2, 35);
  doc.text("TO", col3 + 16, 35);
  doc.setTextColor(23, 23, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`${f.dep}  →  ${f.arr}`, col2, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text("DEPARTURE / ARRIVAL", col2, 49);

  // Details grid
  const cells: [string, string][] = [
    ["FLIGHT", f.flightNo],
    ["DATE", f.date],
    ["SEAT", f.seats.map((s) => s.id).join(", ")],
    ["CABIN", f.cabin],
    ["AIRCRAFT", f.aircraft],
    ["BOOKING", booking.ref],
  ];
  let cx = 8;
  let cy = 62;
  for (const [label, value] of cells) {
    doc.setTextColor(115, 115, 115);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(label, cx, cy);
    doc.setTextColor(23, 23, 23);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(String(value).slice(0, 24), cx, cy + 5);
    cx += 33;
    if (cx > 165) {
      cx = 8;
      cy += 14;
    }
  }

  // Stub divider + QR
  doc.setDrawColor(200, 200, 200);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(172, 24, 172, 84);
  doc.setLineDashPattern([], 0);
  drawQr(doc, booking.ref + booking.type, 178, 30, 26);
  doc.setTextColor(115, 115, 115);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("DEMO ONLY", 191, 64, { align: "center" });

  doc.save(`${booking.ref}-boarding-pass.pdf`);
}

export function downloadBookingPdf(booking: Booking): void {
  if (booking.type === "cinema") downloadCinemaTicketPdf(booking);
  else downloadBoardingPassPdf(booking);
}
