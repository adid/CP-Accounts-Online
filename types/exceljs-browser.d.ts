// exceljs ships a ready-made browser bundle; use it so no Node-only dependencies end up in the app.
declare module "exceljs/dist/exceljs.min.js" {
    import ExcelJS from "exceljs";
    export default ExcelJS;
}
