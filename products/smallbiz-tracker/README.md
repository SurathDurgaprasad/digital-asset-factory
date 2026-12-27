# SmallBiz Tracker v1.0.0

One Excel workbook for a small Indian business: sales, expenses, GST and stock, with a month-by-month dashboard.

## What's inside
- **SmallBiz-Tracker-v1.0.0.xlsx** with six sheets:
  - **Start Here**: a one-page guide and the colour key.
  - **Dashboard**: six headline figures (sales, expenses, profit, net GST payable, unpaid invoices, items to reorder), a 12-month table, expenses by category and a sales-vs-expenses chart.
  - **Sales**: one row per invoice line. Taxable value, GST and invoice total calculate themselves. Unpaid invoices turn red.
  - **Expenses**: one row per bill, with category and payment-mode drop-downs.
  - **Inventory**: opening stock plus stock added minus quantity sold (read from Sales by item name), stock value and a Reorder / Out of stock flag.
  - **Settings**: business name, financial-year start, and the drop-down lists.
- 500 ready rows on each data sheet, about 5,100 formulas, no macros.

## Quick start
1. Open **Settings**. Type your business name and the first day of your financial year (1-Apr-2026 is pre-filled).
2. Delete or overwrite the blue example row (row 5) on Sales, Expenses and Inventory.
3. Type only in yellow cells. Grey cells are formulas.
4. Open **Dashboard** to see the month-by-month picture.

## Tips
- Spell each item the same way on Sales and Inventory, or the stock count won't match. Copy the name from Inventory.
- To start a new year, save a copy of the file, clear the yellow cells on Sales and Expenses, and change the financial-year start.
- Need more than 500 rows? Insert rows inside the table (above the last row) and copy the grey formulas down.

## Works in
Microsoft Excel 2010 or later (Windows and Mac), LibreOffice Calc 7+, and Google Sheets (File > Import > Upload). The chart may look slightly different in Google Sheets.

## Important
This workbook is a record-keeping aid. It is not a GST return, invoice software or tax advice. Check figures with your accountant or the GST portal before you file.
