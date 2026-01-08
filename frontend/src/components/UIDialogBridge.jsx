import React from "react";
import { useConfirm } from "./ConfirmProvider.jsx";
import { setUIDialogBridge } from "../lib/uiDialogs.js";

export default function UIDialogBridge() {
  const { alert, confirm } = useConfirm();

  React.useEffect(() => {
    setUIDialogBridge({ alert, confirm });
  }, [alert, confirm]);

  return null;
}
