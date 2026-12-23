import { FileTypeRule, FileUploadField, MaxFileSizeRule, NhswFileUpload, useFields } from '@dhcw/design-system-react';
import { Try } from '../Try.js';

export default function FileUploadPage() {
  const { letter } = useFields(() => ({
    letter: new FileUploadField('letter', 'Upload your letter', {
      hint: 'PDF, JPG or PNG, up to 5MB',
      required: 'Choose a file',
      rules: [
        new FileTypeRule('The selected file must be a PDF, JPG or PNG', ['.pdf', '.jpg', '.png']),
        new MaxFileSizeRule(5 * 1024 * 1024, 'The selected file must be 5MB or smaller'),
      ],
    }),
  }));
  return (
    <Try field={letter} answer={([file]) => `You chose ${file.name}.`}>
      {/* onFilesChosen gives you the browser's own File, to send to your server. Check it again there. */}
      <NhswFileUpload field={letter} onFilesChosen={() => {}} />
    </Try>
  );
}
