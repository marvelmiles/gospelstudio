import { FileUp, FolderUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ImportPicker } from "./useImportPicker";

export const ImportMenuButton = ({
  chooseFiles,
  chooseFolder,
}: Pick<ImportPicker, "chooseFiles" | "chooseFolder">) => {
  const button = (
    <Button
      variant="secondary"
      title="Upload Word, PowerPoint or PDF files"
      onClick={chooseFolder ? undefined : chooseFiles}
    >
      <Upload size={16} />
      Upload
    </Button>
  );
  if (!chooseFolder) return button;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={chooseFiles}>
          <FileUp />
          Upload files
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={chooseFolder}>
          <FolderUp />
          Upload a folder
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
