export default function ConnectorConfigPage({ params }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configure Connector</h1>
        <p className="text-muted-foreground">
          Configure connector: {params.connectorId}
        </p>
      </div>
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
        <p className="text-center text-muted-foreground">
          Connector configuration coming soon...
        </p>
      </div>
    </div>
  );
}
