#!/usr/bin/env python3
"""Validate and safely import the Tamil Nadu crop eligibility dataset.

The default mode is a dry run. Use --apply to upsert the current dataset version
and activate it. Use --activate-version to roll back to a previously imported
version without deleting any records.
"""

import argparse
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.config.tamil_nadu_crop_eligibility import (  # noqa: E402
    load_and_validate,
    status_summary,
)
from shared.schemas.crop_eligibility import (  # noqa: E402
    CropEligibilityStatus,
    EligibilityDataset,
    SourceRegistry,
)

DATASET_COLLECTION = "crop_eligibility"
SOURCE_COLLECTION = "crop_eligibility_sources"
VERSION_COLLECTION = "crop_eligibility_versions"


def build_import_documents(
    dataset: EligibilityDataset, registry: SourceRegistry
) -> Dict[str, List[Dict[str, Any]]]:
    imported_at = datetime.now(timezone.utc)
    counts = dict(status_summary(dataset))

    crop_documents = []
    for crop in dataset.crops:
        document = crop.model_dump(mode="json")
        document.update(
            {
                "dataset_version": dataset.dataset_version,
                "active": False,
                "imported_at": imported_at,
            }
        )
        crop_documents.append(document)

    source_documents = []
    for source in registry.sources:
        document = source.model_dump(mode="json")
        document.update(
            {
                "dataset_version": dataset.dataset_version,
                "active": False,
                "imported_at": imported_at,
            }
        )
        source_documents.append(document)

    version_document = {
        "dataset_version": dataset.dataset_version,
        "state": dataset.state,
        "schema_version": dataset.schema_version,
        "source_schema_version": registry.schema_version,
        "crop_count": len(dataset.crops),
        "source_count": len(registry.sources),
        "status_counts": counts,
        "imported_at": imported_at,
        "active": False,
    }

    return {
        "crops": crop_documents,
        "sources": source_documents,
        "version": [version_document],
    }


def _collection_indexes(db) -> None:
    db[DATASET_COLLECTION].create_index(
        [("dataset_version", 1), ("crop_id", 1)], unique=True
    )
    db[SOURCE_COLLECTION].create_index(
        [("dataset_version", 1), ("source_id", 1)], unique=True
    )
    db[VERSION_COLLECTION].create_index([("dataset_version", 1)], unique=True)
    db[VERSION_COLLECTION].create_index([("active", 1)])


def apply_version(db, documents: Dict[str, List[Dict[str, Any]]], version: str) -> None:
    from pymongo import ReplaceOne

    _collection_indexes(db)

    crop_ops = [
        ReplaceOne(
            {
                "dataset_version": document["dataset_version"],
                "crop_id": document["crop_id"],
            },
            document,
            upsert=True,
        )
        for document in documents["crops"]
    ]
    source_ops = [
        ReplaceOne(
            {
                "dataset_version": document["dataset_version"],
                "source_id": document["source_id"],
            },
            document,
            upsert=True,
        )
        for document in documents["sources"]
    ]

    db[DATASET_COLLECTION].bulk_write(crop_ops, ordered=True)
    db[SOURCE_COLLECTION].bulk_write(source_ops, ordered=True)
    db[VERSION_COLLECTION].replace_one(
        {"dataset_version": version}, documents["version"][0], upsert=True
    )

    db[VERSION_COLLECTION].update_many(
        {"dataset_version": {"$ne": version}}, {"$set": {"active": False}}
    )
    db[VERSION_COLLECTION].update_one(
        {"dataset_version": version}, {"$set": {"active": True}}
    )
    db[DATASET_COLLECTION].update_many(
        {"dataset_version": {"$ne": version}}, {"$set": {"active": False}}
    )
    db[DATASET_COLLECTION].update_many(
        {"dataset_version": version}, {"$set": {"active": True}}
    )
    db[SOURCE_COLLECTION].update_many(
        {"dataset_version": {"$ne": version}}, {"$set": {"active": False}}
    )
    db[SOURCE_COLLECTION].update_many(
        {"dataset_version": version}, {"$set": {"active": True}}
    )


def activate_version(db, version: str) -> bool:
    _collection_indexes(db)
    version_document = db[VERSION_COLLECTION].find_one({"dataset_version": version})
    if version_document is None:
        return False

    for collection_name in (VERSION_COLLECTION, DATASET_COLLECTION, SOURCE_COLLECTION):
        db[collection_name].update_many({}, {"$set": {"active": False}})
        db[collection_name].update_many(
            {"dataset_version": version}, {"$set": {"active": True}}
        )
    return True


def _connect(mongodb_url: str, mongodb_db: str):
    from pymongo import MongoClient

    client = MongoClient(mongodb_url, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    return client, client[mongodb_db]


def _print_summary(dataset: EligibilityDataset, registry: SourceRegistry) -> None:
    counts = status_summary(dataset)
    print(f"Dataset: {dataset.dataset_version}")
    print(f"Crops: {len(dataset.crops)}")
    print(f"Sources: {len(registry.sources)}")
    print(
        "Statuses: "
        + ", ".join(
            f"{status.value}={counts.get(status.value, 0)}"
            for status in CropEligibilityStatus
        )
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Upsert and activate the dataset")
    parser.add_argument(
        "--activate-version",
        metavar="VERSION",
        help="Activate a previously imported dataset version without deleting data",
    )
    parser.add_argument("--dataset", type=Path, default=None, help="Dataset JSON path")
    parser.add_argument("--sources", type=Path, default=None, help="Source registry JSON path")
    parser.add_argument(
        "--mongodb-url",
        default=os.getenv("MONGODB_URL", "mongodb://localhost:27017"),
        help="MongoDB connection URL",
    )
    parser.add_argument(
        "--mongodb-db",
        default=os.getenv("MONGODB_DB", "agriorchard"),
        help="MongoDB database name",
    )
    args = parser.parse_args()

    if args.apply and args.activate_version:
        parser.error("--apply and --activate-version are mutually exclusive")

    if args.activate_version:
        client, db = _connect(args.mongodb_url, args.mongodb_db)
        try:
            if not activate_version(db, args.activate_version):
                print(f"Version not found: {args.activate_version}", file=sys.stderr)
                return 1
        finally:
            client.close()
        print(f"Activated version: {args.activate_version}")
        return 0

    dataset, registry = load_and_validate(args.dataset, args.sources)
    _print_summary(dataset, registry)

    if not args.apply:
        print("Dry run only. No database changes were made.")
        print("Use --apply to import and activate this version.")
        return 0

    documents = build_import_documents(dataset, registry)
    client, db = _connect(args.mongodb_url, args.mongodb_db)
    try:
        apply_version(db, documents, dataset.dataset_version)
    finally:
        client.close()

    print(f"Imported and activated version: {dataset.dataset_version}")
    print("Previous versions were retained and deactivated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
