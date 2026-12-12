from pathlib import Path

path = Path(r"d:\Code\Vista\frontend\src\modules\patients\PatientProfile.jsx")
text = path.read_text(encoding="utf-8")

start = text.find("async function link(event)")
if start < 0:
    raise SystemExit("link function not found")

form_marker = '{canEdit && <form className="patient-inline-form"'
form_start = text.find(form_marker, start)
if form_start < 0:
    raise SystemExit("inline form not found")

# End of the form expression: </form>}
form_end = text.find("</form>}", form_start)
if form_end < 0:
    raise SystemExit("form end not found")
form_end += len("</form>}")

# Remove link function through just before "if (error)"
if_error = text.find("if (error) return <ErrorPanel", start)
if if_error < 0:
    raise SystemExit("error panel not found")

# Remove link function block
text = text[:start] + text[if_error:form_start] + text[form_end:]
path.write_text(text, encoding="utf-8")
print("Removed link form and link handler")
