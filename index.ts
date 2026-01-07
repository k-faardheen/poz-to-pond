#! /usr/bin/env bun

import fs from "fs/promises";
import { addDays, format, isWeekend, parse, subDays } from "date-fns";
import Table from "cli-table";
import figlet from "figlet";

const data = await fs.readFile(
  `${__dirname}/data/mauritius_public_holidays_2026.csv`,
  "utf-8"
);

const cleanedData = data.split("\n").slice(1).filter(Boolean);

const holidayData = cleanedData.map((row) => {
  const [date, holidayName] = row.split(",");
  return { date, holidayName };
});

type holidayObj = {
  holidayDate: string;
  holidayName: string;
  opportunitiesDate: string;
};

let holidayPondMap: Map<string, holidayObj[]> = new Map();

const pondBuilder = (date: string, span: string): string[] => {
  let currentDate = parse(date, "yyyy-MM-dd", new Date());
  let pondDays: string[] = [];

  const move = (d: Date) =>
    span === "BACKWARD" ? subDays(d, 1) : addDays(d, 1);

  while (true) {
    const nextDate = move(currentDate);

    if (isWeekend(nextDate)) {
      break;
    }

    currentDate = nextDate;
    pondDays.push(format(currentDate, "do MMM yyyy"));
  }

  return pondDays;
};

holidayData.forEach(({ date, holidayName }) => {
  if (isWeekend(date!)) return;
  const key = format(date!, "MMM");

  const backwardCount = pondBuilder(date!, "BACKWARD");
  const forwardCount = pondBuilder(date!, "FORWARD");

  const chosen =
    backwardCount.length > forwardCount.length ? forwardCount : backwardCount;

  if (!chosen.length) return;

  if (holidayPondMap.has(key)) {
    holidayPondMap.get(key)!.push({
      holidayDate: `${format(date!, "do MMM yyyy")}`,
      holidayName: holidayName!,
      opportunitiesDate: chosen.join(", "),
    });
  } else {
    holidayPondMap.set(key, [
      {
        holidayDate: `${format(date!, "do MMM yyyy")}`,
        holidayName: holidayName!,
        opportunitiesDate: chosen.join(", "),
      },
    ]);
  }
});

let table = new Table({
  head: ["Month", "Holiday Date", "Holiday Name", "Opportunities Date"],
});

for (const [key, value] of holidayPondMap) {
  for (const holiday of value) {
    table.push([
      key,
      holiday.holidayDate,
      holiday.holidayName,
      holiday.opportunitiesDate,
    ]);
  }
}

const text = await figlet.text("POZE TO POND!");
console.log(text);
console.log(table.toString());
